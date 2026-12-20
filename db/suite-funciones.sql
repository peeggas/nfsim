-- Funciones de la Suite (migración "nfsim_suite_funciones"). Ver db/suite-esquema.sql.

-- Corrige nfsim_login: con una cuenta sin RUT propio y un RUT equivocado, v_ok quedaba en null
-- y el intento fallaba con error en vez de responder "credenciales".
create or replace function nfsim_login(p_correo text, p_rut text, p_clave text) returns jsonb
language plpgsql set search_path = public, extensions as $$
declare
  v_correo text := lower(btrim(coalesce(p_correo, '')));
  v_rut text := nfsim_rut(p_rut);
  u usuarios%rowtype;
  v_ok boolean := false;
  v_rut_empresa text;
begin
  if (select count(*) from intentos_acceso
      where correo = v_correo and not exito and created_at > now() - interval '15 minutes'
        and id > coalesce((select max(id) from intentos_acceso where correo = v_correo and exito), 0)
     ) >= 8 then
    return jsonb_build_object('error', 'bloqueado');
  end if;

  select * into u from usuarios where lower(correo) = v_correo;
  if found and u.clave_hash is not null then
    v_ok := u.clave_hash = crypt(coalesce(p_clave, ''), u.clave_hash);
  else
    perform crypt(coalesce(p_clave, ''), gen_salt('bf', 10));  -- misma demora si el correo no existe
  end if;

  if v_ok then
    select e.rut into v_rut_empresa from empresas e
     where e.id = coalesce(u.empresa_id, (select l.empresa_id from locales l where l.id = u.local_id));
    v_ok := coalesce(v_rut is not null and (v_rut = u.rut or v_rut = v_rut_empresa) and u.activo, false);
  end if;

  insert into intentos_acceso(correo, exito) values (v_correo, v_ok);
  if not v_ok then return jsonb_build_object('error', 'credenciales'); end if;
  update usuarios set ultimo_acceso = now() where id = u.id;
  return nfsim_estado_usuario(u.id);
end;
$$;

revoke execute on function nfsim_login(text, text, text) from public, anon, authenticated;

create or replace function suite_err(p_estado int, p_mensaje text) returns void
language plpgsql as $$
begin
  raise exception using errcode = 'PT' || p_estado::text, message = p_mensaje;
end;
$$;

-- RUT chileno válido (dígito verificador módulo 11). Recibe el RUT normalizado: 76354771K.
create or replace function suite_rut_valido(p text) returns boolean
language plpgsql immutable as $$
declare
  cuerpo text; dv text; suma int := 0; mult int := 2; i int; r int; esperado text;
begin
  if p is null or p !~ '^[0-9]{6,8}[0-9K]$' then return false; end if;
  cuerpo := left(p, length(p) - 1);
  dv := right(p, 1);
  for i in reverse length(cuerpo)..1 loop
    suma := suma + substr(cuerpo, i, 1)::int * mult;
    mult := case when mult = 7 then 2 else mult + 1 end;
  end loop;
  r := 11 - (suma % 11);
  esperado := case when r = 11 then '0' when r = 10 then 'K' else r::text end;
  return dv = esperado;
end;
$$;

-- ------------------------------------------------------------------ Lectura

create or replace function suite_marca(l locales) returns jsonb
language sql stable as $$
  select jsonb_build_object(
    'logo', coalesce(l.marca->>'logo', ''),
    'primary', coalesce(l.marca->>'primary', '#143D32'),
    'accent', coalesce(l.marca->>'accent', '#F5D69E'),
    'background', coalesce(l.marca->>'background', '#FAF9F4'),
    'logoOnly', coalesce((l.marca->>'logoOnly')::boolean, false))
$$;

create or replace function suite_tienda(p_id text) returns jsonb
language plpgsql stable as $$
declare l locales%rowtype;
begin
  select * into l from locales where id = p_id;
  if not found then perform suite_err(404, 'No se encontró este local.'); end if;
  return jsonb_build_object('id', l.id, 'title', l.nombre, 'kind', l.tipo, 'zone', l.comuna,
    'plan', l.plan, 'brand', suite_marca(l), 'company', l.empresa_id, 'demo', l.es_demo);
end;
$$;

-- Clave con la que la Suite identifica cada plato: la referencia de las fotos incluidas
-- (número del catálogo o "burger") o el id del plato.
create or replace function suite_clave(p platos) returns jsonb
language sql immutable as $$
  select case
    when p.ref ~ '^[0-9]{1,4}$' then to_jsonb(p.ref::int)
    when p.ref is not null then to_jsonb(p.ref)
    else to_jsonb(p.id) end
$$;

create or replace function suite_carta(p_local text) returns jsonb
language sql stable as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', suite_clave(p),
      'n', coalesce(p.nombres, jsonb_build_array(p.nombre, p.nombre, p.nombre)),
      'p', p.precio,
      'on', p.disponible,
      'g', p.grupo,
      'photo', p.foto,
      'description', coalesce(p.descripcion, ''))
    order by p.orden, p.created_at, p.id), '[]'::jsonb)
  from platos p where p.local_id = p_local
$$;

create or replace function suite_plato(p_local text, p_clave jsonb) returns platos
language sql stable as $$
  select * from platos p where p.local_id = p_local and suite_clave(p) = p_clave limit 1
$$;

create or replace function suite_eventos(p_local text) returns jsonb
language sql stable as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', a.id, 'tab', a.mesa, 'kind', a.tipo, 'state', a.estado,
      'created', floor(extract(epoch from a.creado) * 1000)::bigint,
      'items', a.items, 'visit', left(a.visita, 16), 'live', a.en_vivo) order by a.id desc), '[]'::jsonb)
  from (select * from actividad where local_id = p_local order by id desc limit 500) a
$$;

create or replace function suite_cuentas(p_local text) returns jsonb
language sql stable as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', u.id, 'email', u.correo, 'name', u.nombre, 'role', u.rol, 'rut', u.rut,
      'active', u.activo, 'mustChange', u.debe_cambiar_clave)
    order by case u.rol when 'dueno' then 0 when 'cocina' then 1 else 2 end, u.created_at), '[]'::jsonb)
  from usuarios u, locales l
  where l.id = p_local and u.rol <> 'admin'
    and ((u.rol = 'dueno' and u.empresa_id is not null and u.empresa_id = l.empresa_id) or u.local_id = l.id)
$$;

-- ------------------------------------------------------------------ Estadísticas
-- Igual que la Suite: los locales de demostración (perfil 0) muestran una base de ejemplo más
-- lo que pasa en vivo. Los locales reales muestran solo su actividad real.
create or replace function suite_stats(p_local text, p_dias int) returns jsonb
language plpgsql stable as $$
declare
  tz constant text := 'America/Santiago';
  meses constant text[] := array['ene','feb','mar','abr','may','jun','jul','ago','sept','oct','nov','dic'];
  i int; d int; k int; vol int; n int;
  money bigint := 0; cnt int := 0; reviews int := 0; rating numeric; average numeric;
  hoy date := (now() at time zone tz)::date;
  desde date := hoy - (p_dias - 1);
  serie int[]; etiquetas text[]; horas int[];
  unidades jsonb := '{}'::jsonb;
  pesos int[] := array[2,5,9,10,12,10,5,8,10,8,3,4,1,0,0];
  mejores text[] := array['8','1','27','3','2','19'];
  base int[] := array[42,36,29,24,18,16];
  nombre text; e record; it jsonb; v_h int; idx int;
begin
  select perfil into i from locales where id = p_local;
  if p_dias = 1 then
    horas := array(select generate_series(8, 22));
    serie := array_fill(0, array[15]);
  else
    serie := array_fill(0, array[p_dias]);
  end if;

  if i = 0 then
    for d in 0 .. p_dias - 1 loop
      vol := 87 + case when d > 0 then ((d * 17) % 40) - 17 else 0 end;
      cnt := cnt + vol;
      money := money + 689900 + case when d > 0 then (vol - 85) * 3100 else 0 end;
      reviews := reviews + 18 + (d % 6);
      if p_dias <> 1 then serie[p_dias - d] := vol; end if;
      for k in 1 .. 6 loop
        select coalesce(p.nombres->>0, p.nombre) into nombre from platos p where p.local_id = p_local and p.ref = mejores[k];
        if nombre is not null then
          unidades := jsonb_set(unidades, array[nombre], to_jsonb(coalesce((unidades->>nombre)::int, 0) + base[k] - 6 + (d % 4)));
        end if;
      end loop;
    end loop;
    if p_dias = 1 then serie := pesos; end if;
    rating := 4.9;
    average := 8;
  end if;

  for e in
    select a.creado, a.items, (a.creado at time zone tz) as local_ts from actividad a
    where a.local_id = p_local and a.tipo = 'order' and a.en_vivo
      and a.creado >= now() - make_interval(days => p_dias + 1)
      and (a.creado at time zone tz)::date >= desde
  loop
    cnt := cnt + 1;
    if p_dias = 1 then
      v_h := extract(hour from e.local_ts)::int;
      idx := array_position(horas, v_h);
      if idx is null then
        horas := horas || v_h;
        serie := serie || 0;
        idx := array_length(horas, 1);
      end if;
      serie[idx] := serie[idx] + 1;
    else
      idx := p_dias - (hoy - e.local_ts::date);
      if idx between 1 and p_dias then serie[idx] := serie[idx] + 1; end if;
    end if;
    for it in select * from jsonb_array_elements(e.items) loop
      nombre := it->'n'->>0;
      money := money + coalesce((it->>'p')::int, 0) * coalesce((it->>'q')::int, 0);
      unidades := jsonb_set(unidades, array[nombre], to_jsonb(coalesce((unidades->>nombre)::int, 0) + coalesce((it->>'q')::int, 0)));
    end loop;
  end loop;

  if i is null then
    select round(avg(r.rating)::numeric, 1), count(*) into rating, reviews from resenas r
     where r.local_id = p_local and (r.created_at at time zone tz)::date >= desde;
    select round(avg(extract(epoch from (a.listo - a.creado)) / 60)) into average from actividad a
     where a.local_id = p_local and a.listo is not null and a.en_vivo and (a.creado at time zone tz)::date >= desde;
  end if;

  if p_dias = 1 then
    -- Ordena las horas (si hubo pedidos antes de las 8 o después de las 22).
    select array_agg(x.hora order by x.hora), array_agg(x.valor order by x.hora) into horas, serie
      from unnest(horas, serie) as x(hora, valor);
    etiquetas := array(select y.hora || 'h' from unnest(horas) as y(hora));
  else
    etiquetas := array(select extract(day from g)::int || ' ' || meses[extract(month from g)::int]
                         from generate_series(desde, hoy, interval '1 day') g);
  end if;

  return jsonb_build_object(
    'money', money, 'count', cnt, 'rating', rating, 'reviews', reviews, 'average', average,
    'series', (select coalesce(jsonb_agg(jsonb_build_object('label', etiquetas[x], 'value', serie[x]) order by x), '[]')
                 from generate_series(1, array_length(serie, 1)) x),
    'best', (select coalesce(jsonb_agg(jsonb_build_array(key, value::int) order by value::int desc, key), '[]')
               from (select key, value from jsonb_each_text(unidades) order by value::int desc, key limit 7) t));
end;
$$;

-- ------------------------------------------------------------------ Sesión y permisos
-- p_ses viene de la cookie firmada: {"u": id de la cuenta, "v": versión, "demo": true, "ls": [locales de la demo]}.
create or replace function suite_yo(p_ses jsonb) returns jsonb
language plpgsql stable as $$
declare u usuarios%rowtype; locs jsonb;
begin
  if coalesce((p_ses->>'demo')::boolean, false) then
    select coalesce(jsonb_agg(l.id), '[]') into locs from locales l
     where l.es_demo and l.demo_expira > now() and l.id in (select jsonb_array_elements_text(coalesce(p_ses->'ls', '[]')));
    if jsonb_array_length(locs) = 0 then perform suite_err(401, 'La demo terminó. Abre una nueva desde nfsim.cl/demo.'); end if;
    return jsonb_build_object('id', null, 'email', '', 'name', 'Visita de prueba', 'role', 'dueno',
      'demo', true, 'mustChange', false, 'stores', locs, 'store', locs->>0);
  end if;
  select * into u from usuarios where id = p_ses->>'u';
  if not found or not u.activo or u.version_sesion is distinct from (p_ses->>'v')::int then
    perform suite_err(401, 'Inicia sesión para consultar tu panel.');
  end if;
  if u.rol = 'admin' then
    select coalesce(jsonb_agg(l.id order by l.nombre), '[]') into locs from locales l where not l.es_demo;
  elsif u.rol = 'dueno' then
    select coalesce(jsonb_agg(l.id order by l.nombre), '[]') into locs from locales l where not l.es_demo and l.empresa_id = u.empresa_id;
  else
    locs := case when u.local_id is null then '[]'::jsonb else jsonb_build_array(u.local_id) end;
  end if;
  return jsonb_build_object('id', u.id, 'email', u.correo, 'name', u.nombre, 'role', u.rol, 'demo', false,
    'mustChange', u.debe_cambiar_clave, 'stores', locs, 'company', u.empresa_id,
    'store', case when u.rol <> 'admin' and jsonb_array_length(locs) = 1 then locs->>0 end);
end;
$$;

create or replace function suite_acceso(p_yo jsonb, p_local text) returns void
language plpgsql stable as $$
begin
  if p_local is null or not (p_yo->'stores' ? p_local) then
    perform suite_err(403, 'No tienes acceso a este local.');
  end if;
end;
$$;

-- ------------------------------------------------------------------ Escritura

-- Guarda un logo o foto. Recibe "data:image/webp;base64,..." o la ruta que ya tenía.
create or replace function suite_medio(p_local text, p_valor text, p_previo text) returns text
language plpgsql as $$
declare
  b bytea; png boolean; ok boolean; clave text;
begin
  if coalesce(p_valor, '') = '' then return ''; end if;
  if p_previo <> '' and p_valor = p_previo then return p_previo; end if;
  if length(p_valor) > 320000 or p_valor !~ '^data:image/(webp|png);base64,[A-Za-z0-9+/]+={0,2}$' then
    perform suite_err(400, 'Imagen no válida. Sube una foto o logo más pequeño.');
  end if;
  png := p_valor like 'data:image/png;%';
  b := decode(substr(p_valor, strpos(p_valor, ',') + 1), 'base64');
  if length(b) < 24 then perform suite_err(400, 'El archivo de imagen no es válido.'); end if;
  if png then
    ok := encode(substr(b, 1, 8), 'hex') = '89504e470d0a1a0a' and convert_from(substr(b, 13, 4), 'SQL_ASCII') = 'IHDR'
      and (get_byte(b, 16) * 16777216 + get_byte(b, 17) * 65536 + get_byte(b, 18) * 256 + get_byte(b, 19)) <= 900
      and (get_byte(b, 20) * 16777216 + get_byte(b, 21) * 65536 + get_byte(b, 22) * 256 + get_byte(b, 23)) <= 900;
  else
    ok := convert_from(substr(b, 1, 4), 'SQL_ASCII') = 'RIFF' and convert_from(substr(b, 9, 4), 'SQL_ASCII') = 'WEBP'
      and (get_byte(b, 4) + get_byte(b, 5) * 256 + get_byte(b, 6) * 65536 + get_byte(b, 7) * 16777216) = length(b) - 8;
  end if;
  if not ok then perform suite_err(400, 'El archivo de imagen no es válido.'); end if;
  clave := encode(gen_random_bytes(24), 'base64');
  clave := translate(clave, '+/=', '-_');
  insert into medios(id, local_id, tipo, datos) values (clave, p_local, case when png then 'png' else 'webp' end, b);
  return '/media/' || clave || case when png then '.png' else '.webp' end;
end;
$$;

create or replace function suite_borrar_medio(p_local text, p_ruta text) returns void
language sql as $$
  delete from medios where local_id = p_local and coalesce(p_ruta, '') like '/media/%'
    and id = split_part(substr(p_ruta, 8), '.', 1)
$$;

create or replace function suite_diseno(p_local text, p_marca jsonb) returns void
language plpgsql as $$
declare previo text; logo text; hex constant text := '^#[0-9a-fA-F]{6}$';
begin
  if p_marca is null or coalesce(p_marca->>'primary', '') !~ hex or coalesce(p_marca->>'accent', '') !~ hex
     or coalesce(p_marca->>'background', '') !~ hex then
    perform suite_err(400, 'Los tres colores deben tener el formato #123ABC.');
  end if;
  select coalesce(marca->>'logo', '') into previo from locales where id = p_local;
  logo := suite_medio(p_local, p_marca->>'logo', previo);
  if previo <> '' and previo <> logo then perform suite_borrar_medio(p_local, previo); end if;
  update locales set marca = jsonb_build_object('logo', logo,
      'primary', upper(p_marca->>'primary'), 'accent', upper(p_marca->>'accent'), 'background', upper(p_marca->>'background'),
      'logoOnly', logo <> '' and coalesce((p_marca->>'logoOnly')::boolean, false))
   where id = p_local;
end;
$$;

create or replace function suite_texto(v text, maximo int, etiqueta text) returns text
language plpgsql immutable as $$
begin
  if v is null or btrim(v) = '' or length(v) > maximo then
    perform suite_err(400, 'Revisa el campo «' || etiqueta || '».');
  end if;
  return btrim(v);
end;
$$;

create or replace function suite_clave_valida(v text) returns text
language plpgsql immutable as $$
begin
  if v is null or length(v) < 10 or length(v) > 128 or btrim(v) = '' then
    perform suite_err(400, 'Usa una contraseña de 10 a 128 caracteres.');
  end if;
  return v;
end;
$$;

-- Crea una cuenta con contraseña temporal (la persona la cambia al entrar).
create or replace function suite_crear_cuenta(p_local text, p_c jsonb, p_rol text) returns void
language plpgsql as $$
declare
  v_correo text := lower(suite_texto(p_c->>'email', 190, 'Correo'));
  v_rut text := nfsim_rut(p_c->>'rut');
  v_emp text;
begin
  if v_correo !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then perform suite_err(400, 'Escribe un correo válido.'); end if;
  if p_rol not in ('dueno', 'cocina', 'mesero') then perform suite_err(400, 'Elige el tipo de cuenta.'); end if;
  if coalesce(v_rut, '') = '' then
    if p_rol = 'dueno' then perform suite_err(400, 'Escribe el RUT del dueño.'); end if;
    v_rut := null;
  elsif not suite_rut_valido(v_rut) then
    perform suite_err(400, 'El RUT de la persona no es válido. Revisa el dígito verificador.');
  end if;
  if exists (select 1 from usuarios where lower(correo) = v_correo) then
    perform suite_err(409, 'Ese correo ya tiene una cuenta. Utiliza otro correo.');
  end if;
  select empresa_id into v_emp from locales where id = p_local;
  if p_rol = 'dueno' and v_emp is null then perform suite_err(400, 'Este local no tiene empresa asignada.'); end if;
  perform nfsim_crear_usuario(suite_texto(p_c->>'name', 80, 'Nombre'), v_correo, v_rut, p_rol,
    case when p_rol = 'dueno' then v_emp end, case when p_rol = 'dueno' then null else p_local end,
    suite_clave_valida(p_c->>'password'));
end;
$$;

create or replace function suite_guardar_plato(p_local text, b jsonb, p_nuevo boolean) returns void
language plpgsql as $$
declare
  v_nombres jsonb; p platos%rowtype; d jsonb := b->'details'; v_foto text;
begin
  if jsonb_typeof(b->'names') <> 'array' or jsonb_array_length(b->'names') <> 3
     or exists (select 1 from jsonb_array_elements(b->'names') x where jsonb_typeof(x) <> 'string' or btrim(x#>>'{}') = '' or length(x#>>'{}') > 82)
     or jsonb_typeof(b->'price') <> 'number' or (b->>'price')::numeric <> floor((b->>'price')::numeric)
     or (b->>'price')::numeric not between 1 and 9999999 or jsonb_typeof(b->'on') <> 'boolean' then
    perform suite_err(400, 'Revisa el nombre y el precio.');
  end if;
  v_nombres := (select jsonb_agg(btrim(x)) from jsonb_array_elements_text(b->'names') x);
  if p_nuevo or d is not null then
    if d is null or jsonb_typeof(d->'g') <> 'number' or (d->>'g')::int not between 0 and 10
       or length(coalesce(d->>'description', '')) > 220 then
      perform suite_err(400, 'Revisa la categoría y descripción.');
    end if;
  end if;
  if p_nuevo then
    insert into platos(local_id, nombre, precio, categoria, disponible, nombres, grupo, descripcion, orden)
    values (p_local, v_nombres->>0, (b->>'price')::int, '', (b->>'on')::boolean, v_nombres, (d->>'g')::int,
            btrim(coalesce(d->>'description', '')), coalesce((select max(orden) + 1 from platos where local_id = p_local), 0))
    returning * into p;
  else
    p := suite_plato(p_local, b->'id');
    if p.id is null then perform suite_err(404, 'El producto ya no existe.'); end if;
    update platos set nombre = v_nombres->>0, nombres = v_nombres, precio = (b->>'price')::int, disponible = (b->>'on')::boolean
     where id = p.id;
  end if;
  if d is not null then
    v_foto := suite_medio(p_local, d->>'photo', p.foto);
    if p.foto <> '' and p.foto <> v_foto then perform suite_borrar_medio(p_local, p.foto); end if;
    update platos set grupo = (d->>'g')::int, descripcion = btrim(coalesce(d->>'description', '')), foto = v_foto where id = p.id;
  end if;
end;
$$;

create or replace function suite_pendiente(a actividad) returns boolean
language sql immutable as $$ select a.estado < case when a.tipo = 'order' then 3 else 1 end $$;

create or replace function suite_avanzar(p_local text, p_id bigint, p_estado int) returns void
language plpgsql as $$
declare a actividad%rowtype;
begin
  select * into a from actividad where id = p_id and local_id = p_local for update;
  if not found then perform suite_err(404, 'Ese registro ya no existe.'); end if;
  if suite_pendiente(a) and a.estado = p_estado then
    update actividad set estado = estado + 1,
      listo = case when tipo = 'order' and estado + 1 = 2 then now() else listo end
     where id = p_id;
  end if;
end;
$$;

-- Nuevo local (y empresa nueva o existente) con su carta inicial y diseño.
create or replace function suite_registrar(b jsonb) returns text
language plpgsql as $$
declare
  v_titulo text := suite_texto(b->>'title', 70, 'Nombre del local');
  v_tipo text := suite_texto(b->>'kind', 40, 'Tipo de local');
  v_comuna text := suite_texto(b->>'zone', 70, 'Comuna');
  v_plan text := suite_texto(b->>'plan', 30, 'Plan');
  v_emp text; v_rut text; v_id text;
begin
  if v_plan not in ('Pro', 'Restaurant', 'Menu', 'Reviews') then perform suite_err(400, 'Selecciona un plan válido.'); end if;
  if coalesce(b->>'template', '') not in ('cafe', 'restaurant', 'bar', 'empty') then
    perform suite_err(400, 'Selecciona una carta inicial.');
  end if;
  if coalesce(b->'company'->>'id', '') <> '' then
    select id into v_emp from empresas where id = b->'company'->>'id';
    if v_emp is null then perform suite_err(404, 'No se encontró la empresa.'); end if;
  else
    v_rut := nfsim_rut(b->'company'->>'rut');
    if not suite_rut_valido(v_rut) then perform suite_err(400, 'El RUT de la empresa no es válido. Revisa el dígito verificador.'); end if;
    if exists (select 1 from empresas where rut = v_rut) then
      perform suite_err(409, 'Ya existe un cliente con ese RUT. Elígelo en «Empresa».');
    end if;
    insert into empresas(nombre, rut) values (suite_texto(coalesce(nullif(b->'company'->>'name', ''), v_titulo), 120, 'Empresa'), v_rut)
    returning id into v_emp;
  end if;
  v_id := coalesce(nullif(trim(both '-' from left(regexp_replace(lower(translate(v_titulo,
            'áéíóúüñÁÉÍÓÚÜÑàèìòùÀÈÌÒÙ', 'aeiouunaeiouunaeiouaeiou')), '[^a-z0-9]+', '-', 'g'), 42)), ''), 'local')
          || '-' || encode(gen_random_bytes(4), 'hex');
  insert into locales(id, nombre, direccion, tipo, comuna, plan, empresa_id)
  values (v_id, v_titulo, v_comuna, v_tipo, v_comuna, v_plan, v_emp);
  insert into platos(local_id, nombre, precio, categoria, nombres, grupo, ref, orden)
  select v_id, t.nombres->>0, t.precio, '', t.nombres, t.grupo, t.ref, t.orden
    from plantillas_carta t where t.plantilla = b->>'template';
  perform suite_diseno(v_id, b->'brand');
  if b->'owner' is not null and coalesce(b->'owner'->>'email', '') <> '' then
    perform suite_crear_cuenta(v_id, b->'owner', 'dueno');
  elsif coalesce(b->'company'->>'id', '') = '' then
    perform suite_err(400, 'Agrega la cuenta del dueño.');
  end if;
  return v_id;
end;
$$;

-- Copia de la carta de ejemplo para cada visita de la demo en vivo. Vence en 24 horas.
create or replace function suite_crear_demo() returns text
language plpgsql as $$
declare v_id text; pick record; plato jsonb;
begin
  delete from locales where es_demo and demo_expira < now();
  delete from actividad where local_id = 'meridiano' and creado < now() - interval '1 day';
  if (select count(*) from locales where es_demo and demo_expira is not null) >= 300 then
    perform suite_err(429, 'Hay muchas demos abiertas. Vuelve a intentarlo en unos minutos.');
  end if;
  v_id := 'demo-' || encode(gen_random_bytes(6), 'hex');
  insert into locales(id, nombre, direccion, tipo, comuna, plan, marca, es_demo, demo_expira, perfil)
  select v_id, nombre, direccion, tipo, comuna, plan, marca, true, now() + interval '24 hours', 0
    from locales where id = 'meridiano';
  if not found then perform suite_err(404, 'Falta la carta de ejemplo de la demo.'); end if;
  insert into platos(local_id, nombre, precio, categoria, disponible, nombres, grupo, ref, orden, descripcion)
  select v_id, nombre, precio, categoria, true, nombres, grupo, ref, orden, descripcion from platos where local_id = 'meridiano';
  for pick in select * from (values ('04', '8', 0, 3), ('12', '3', 1, 7), ('02', '29', 2, 13)) as x(mesa, ref, estado, minutos) loop
    select jsonb_build_object('id', suite_clave(p), 'n', p.nombres, 'p', p.precio, 'q', 2, 'note', '') into plato
      from platos p where p.local_id = v_id and p.ref = pick.ref;
    insert into actividad(local_id, mesa, visita, tipo, estado, creado, items, solicitud, en_vivo)
    values (v_id, pick.mesa, encode(gen_random_bytes(16), 'hex'), 'order', pick.estado,
            now() - make_interval(mins => pick.minutos), jsonb_build_array(plato), encode(gen_random_bytes(12), 'hex'), false);
  end loop;
  return v_id;
end;
$$;

-- ------------------------------------------------------------------ Clientes en la mesa (sin cuenta)
create or replace function suite_visita(p_visita text) returns jsonb
language sql stable as $$
  with ev as (select * from actividad where visita = p_visita),
       cuenta as (select exists (select 1 from ev where tipo = 'bill') as hay)
  select jsonb_build_object('events', coalesce(jsonb_agg(jsonb_build_object(
      'id', e.id, 'tab', e.mesa, 'kind', e.tipo, 'state', e.estado,
      'created', floor(extract(epoch from e.creado) * 1000)::bigint,
      'items', case when (select hay from cuenta) then e.items
                    else (select coalesce(jsonb_agg(x - 'p'), '[]') from jsonb_array_elements(e.items) x) end)
    order by e.id), '[]'::jsonb))
  from ev e
$$;

create or replace function suite_mesa(b jsonb) returns jsonb
language plpgsql as $$
declare
  v_site text := coalesce(b->>'store', 'meridiano');
  l locales%rowtype; v_visita text; prev jsonb; v_accion text := b->>'action';
  v_items jsonb := '[]'; x jsonb; p platos%rowtype; v_ev jsonb;
begin
  if coalesce(b->>'token', '') !~ '^[a-zA-Z0-9-]{32,70}$' or coalesce(b->>'table', '') !~ '^[0-9]{2}$'
     or b->>'table' = '00' or length(v_site) > 70 then
    perform suite_err(400, 'Solicitud no válida.');
  end if;
  select * into l from locales where id = v_site;
  if not found or (l.es_demo and l.demo_expira < now()) then
    perform suite_err(404, 'No se encontró este local.');
  end if;
  v_visita := encode(digest(case when v_site = 'meridiano' then '' else v_site || '#' end
                            || (b->>'token') || '#' || (b->>'table'), 'sha256'), 'hex');
  if v_accion = 'poll' then
    return suite_visita(v_visita) || jsonb_build_object('shop', suite_tienda(v_site), 'menu', suite_carta(v_site));
  end if;
  if coalesce(b->>'key', '') !~ '^[a-zA-Z0-9-]{16,70}$' then perform suite_err(400, 'Solicitud no válida.'); end if;
  if exists (select 1 from actividad where visita = v_visita and solicitud = 'guest:' || (b->>'key')) then
    return suite_visita(v_visita);
  end if;
  if (select count(*) from actividad where visita = v_visita and creado > now() - interval '1 minute') >= 20
     or (select count(*) from actividad where visita = v_visita) >= 200 then
    perform suite_err(429, 'Espera unos minutos antes de volver a intentar.');
  end if;
  if v_accion = 'next' then
    if not l.es_demo then perform suite_err(403, 'Solo el equipo del local puede cambiar el estado.'); end if;
    if not exists (select 1 from actividad where id = (b->>'id')::bigint and visita = v_visita and estado = (b->>'state')::int) then
      perform suite_err(409, 'Actualiza el pedido.');
    end if;
    perform suite_avanzar(v_site, (b->>'id')::bigint, (b->>'state')::int);
    return suite_visita(v_visita);
  end if;
  if v_accion not in ('order', 'call', 'bill') then perform suite_err(400, 'Solicitud no válida.'); end if;
  if v_accion = 'order' then
    if jsonb_typeof(b->'cart') <> 'array' or jsonb_array_length(b->'cart') not between 1 and 120
       or exists (select 1 from actividad where visita = v_visita and tipo = 'bill') then
      perform suite_err(400, 'Revisa tu pedido.');
    end if;
    for x in select * from jsonb_array_elements(b->'cart') loop
      p := suite_plato(v_site, x->'id');
      if p.id is null or not p.disponible or jsonb_typeof(x->'q') <> 'number'
         or (x->>'q')::numeric <> floor((x->>'q')::numeric) or (x->>'q')::int not between 1 and 20 then
        perform suite_err(409, 'Revisa la disponibilidad de los platos.');
      end if;
      v_items := v_items || jsonb_build_array(jsonb_build_object('id', suite_clave(p),
        'n', coalesce(p.nombres, jsonb_build_array(p.nombre, p.nombre, p.nombre)), 'p', p.precio,
        'note', left(btrim(coalesce(x->>'note', '')), 100), 'q', (x->>'q')::int));
    end loop;
  else
    if v_accion = 'bill' and not exists (select 1 from actividad where visita = v_visita and tipo = 'order') then
      perform suite_err(400, 'Primero envía un pedido.');
    end if;
    if exists (select 1 from actividad where visita = v_visita and tipo = v_accion and (estado = 0 or v_accion = 'bill')) then
      return suite_visita(v_visita);
    end if;
  end if;
  insert into actividad(local_id, mesa, visita, tipo, items, solicitud)
  values (v_site, b->>'table', v_visita, v_accion, v_items, 'guest:' || (b->>'key'));
  return suite_visita(v_visita);
end;
$$;

-- ------------------------------------------------------------------ Punto de entrada del panel
create or replace function suite_api(p_accion text, p_ses jsonb, b jsonb) returns jsonb
language plpgsql as $$
declare
  yo jsonb := suite_yo(p_ses);
  rol text := yo->>'role';
  gestor boolean := rol in ('admin', 'dueno');
  demo boolean := (yo->>'demo')::boolean;
  v_local text := b->>'store';
  v_dias int := case when b->>'days' in ('1', '7', '30') then (b->>'days')::int else 1 end;
  v_id text; u usuarios%rowtype; st jsonb;
begin
  if (yo->>'mustChange')::boolean and p_accion <> 'session' then
    perform suite_err(403, 'Crea tu contraseña para continuar.');
  end if;

  if p_accion = 'session' then
    return jsonb_build_object('me', yo,
      'stores', (select coalesce(jsonb_agg(suite_tienda(x) order by l.nombre), '[]')
                   from jsonb_array_elements_text(yo->'stores') x join locales l on l.id = x),
      'companies', case when rol = 'admin' then
        (select coalesce(jsonb_agg(jsonb_build_object('id', e.id, 'name', e.nombre, 'rut', e.rut) order by e.nombre), '[]') from empresas e)
        else '[]'::jsonb end);
  end if;

  if p_accion = 'overview' then
    if not gestor then perform suite_err(403, 'No tienes acceso a esta vista.'); end if;
    return jsonb_build_object('stores', (select coalesce(jsonb_agg(
        suite_tienda(x) || (select jsonb_build_object('money', s->'money', 'count', s->'count', 'rating', s->'rating')
                              from (select suite_stats(x, v_dias) s) q)
          || jsonb_build_object('open', (select count(*) from actividad a where a.local_id = x and suite_pendiente(a)))
        order by l.nombre), '[]')
      from jsonb_array_elements_text(yo->'stores') x join locales l on l.id = x));
  end if;

  if p_accion = 'register' then
    if rol <> 'admin' or demo then perform suite_err(403, 'Solo NFSim puede agregar locales.'); end if;
    v_id := suite_registrar(b);
    return jsonb_build_object('shop', suite_tienda(v_id));
  end if;

  perform suite_acceso(yo, v_local);

  if p_accion = 'branding' then
    if not gestor then perform suite_err(403, 'No tienes acceso a esta acción.'); end if;
    perform suite_diseno(v_local, b->'brand');
    return jsonb_build_object('shop', suite_tienda(v_local));
  end if;

  if p_accion in ('account', 'password', 'active') then
    if not gestor or demo then perform suite_err(403, 'Las cuentas no se pueden cambiar en la demo.'); end if;
    if p_accion = 'account' then
      if rol <> 'admin' and b->>'role' = 'dueno' then perform suite_err(403, 'Solo NFSim puede crear cuentas de dueño.'); end if;
      perform suite_crear_cuenta(v_local, b->'account', b->>'role');
    else
      select u2.* into u from usuarios u2, locales l
       where u2.id = b->>'id' and l.id = v_local and u2.rol <> 'admin'
         and ((u2.rol = 'dueno' and u2.empresa_id = l.empresa_id) or u2.local_id = l.id);
      if u.id is null then perform suite_err(404, 'La cuenta no corresponde a este local.'); end if;
      if rol <> 'admin' and u.rol = 'dueno' then perform suite_err(403, 'Solo NFSim puede cambiar cuentas de dueño.'); end if;
      if u.id = yo->>'id' then perform suite_err(403, 'Usa «Cambiar mi contraseña» para tu propia cuenta.'); end if;
      if p_accion = 'password' then
        perform nfsim_fijar_clave(u.id, suite_clave_valida(b->>'password'), true);
      else
        update usuarios set activo = coalesce((b->>'active')::boolean, false), version_sesion = version_sesion + 1 where id = u.id;
      end if;
    end if;
    return jsonb_build_object('shop', suite_tienda(v_local), 'accounts', suite_cuentas(v_local));
  end if;

  if p_accion = 'advance' then
    perform suite_avanzar(v_local, (b->>'id')::bigint, (b->>'state')::int);
  elsif p_accion in ('edit', 'product') then
    if not gestor then perform suite_err(403, 'Solo el dueño puede editar la carta.'); end if;
    perform suite_guardar_plato(v_local, b, p_accion = 'product');
  elsif p_accion <> 'report' then
    perform suite_err(400, 'Acción desconocida.');
  end if;

  return jsonb_build_object(
    'shop', suite_tienda(v_local),
    'stats', case when gestor then suite_stats(v_local, v_dias) end,
    'events', suite_eventos(v_local),
    'menu', suite_carta(v_local),
    'accounts', case when gestor and not demo then suite_cuentas(v_local) end);
end;
$$;

-- Imagen guardada (para /media/<id>.webp).
create or replace function suite_imagen(p_id text) returns jsonb
language sql stable as $$
  select jsonb_build_object('type', tipo, 'data', encode(datos, 'base64')) from medios where id = p_id
$$;

-- Nadie fuera del servidor (anon, authenticated) puede llamar a estas funciones.
do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname like 'suite\_%' loop
    execute format('revoke execute on function %s from public, anon, authenticated', f.sig);
  end loop;
end;
$$;

-- Las funciones usan digest() y gen_random_bytes(), que en Supabase están en el esquema extensions.
do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname like 'suite\_%' loop
    execute format('alter function %s set search_path = public, extensions', f.sig);
  end loop;
end;
$$;
