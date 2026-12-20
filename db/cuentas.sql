-- Cuentas, inicio de sesión y demo en vivo (migraciones "nfsim_rol_dueno" y "nfsim_cuentas").
--
-- Empresas: cada cliente de NFSim es una empresa (RUT) con uno o más locales.
-- Roles: admin (NFSim, ve todo), dueno (su empresa), cocina y mesero (un local).
-- Las contraseñas se guardan con bcrypt (pgcrypto) y solo el servidor, con la clave secreta,
-- puede ejecutar estas funciones.

-- Migración 1 (sola, porque un valor nuevo de enum no se puede usar en la misma transacción):
-- alter type rol_usuario add value if not exists 'dueno';

create table empresas (
  id         text primary key default gen_random_uuid()::text,
  nombre     text not null,
  rut        text not null unique check (rut ~ '^[0-9]{7,8}[0-9K]$'),  -- normalizado: 76354771K
  created_at timestamptz not null default now()
);
alter table empresas enable row level security;

alter table locales
  add column empresa_id  text references empresas(id) on delete cascade,
  add column es_demo     boolean not null default false,
  add column demo_expira timestamptz;                -- locales de la demo en vivo: se borran solos
create index locales_empresa_idx on locales(empresa_id);
create index locales_demo_idx on locales(demo_expira) where es_demo;

alter table usuarios
  add column correo             text,
  add column rut                text check (rut is null or rut ~ '^[0-9]{7,8}[0-9K]$'),
  add column empresa_id         text references empresas(id) on delete cascade,  -- dueños
  add column clave_hash         text,
  add column debe_cambiar_clave boolean not null default true,
  add column activo             boolean not null default true,
  add column version_sesion     integer not null default 1,  -- cambia la clave: se cierran las sesiones
  add column ultimo_acceso      timestamptz;
create unique index usuarios_correo_uq on usuarios(lower(correo));
create index usuarios_empresa_idx on usuarios(empresa_id);

create table intentos_acceso (
  id         bigint generated always as identity primary key,
  correo     text not null,
  exito      boolean not null,
  created_at timestamptz not null default now()
);
create index intentos_acceso_idx on intentos_acceso(correo, created_at desc);
alter table intentos_acceso enable row level security;

-- 76.354.771-k -> 76354771K
create function nfsim_rut(p text) returns text language sql immutable as $$
  select nullif(upper(regexp_replace(coalesce(p, ''), '[^0-9kK]', '', 'g')), '')
$$;

-- Lo que la app guarda en la sesión: rol, empresa y locales que puede ver.
create function nfsim_estado_usuario(p_id text) returns jsonb
language sql stable set search_path = public as $$
  select jsonb_build_object(
    'id', u.id, 'nombre', u.nombre, 'rol', u.rol, 'correo', u.correo, 'rut', u.rut,
    'empresa_id', coalesce(u.empresa_id, l.empresa_id), 'local_id', u.local_id,
    'activo', u.activo, 'debe_cambiar_clave', u.debe_cambiar_clave, 'version_sesion', u.version_sesion,
    'locales', case
      when u.rol = 'dueno' then coalesce(
        (select jsonb_agg(x.id order by x.nombre) from locales x where x.empresa_id = u.empresa_id and not x.es_demo),
        '[]'::jsonb)
      when u.local_id is not null then jsonb_build_array(u.local_id)
      else '[]'::jsonb end)
  from usuarios u left join locales l on l.id = u.local_id
  where u.id = p_id
$$;

-- Inicio de sesión con RUT (de la empresa o de la persona), correo y contraseña.
-- Devuelve el estado del usuario o {"error": "credenciales" | "bloqueado"}.
-- No lanza excepciones para que el intento fallido quede registrado.
create function nfsim_login(p_correo text, p_rut text, p_clave text) returns jsonb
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

-- Fija una contraseña. Temporal = la persona debe cambiarla al entrar.
create function nfsim_fijar_clave(p_usuario text, p_clave text, p_temporal boolean) returns jsonb
language plpgsql set search_path = public, extensions as $$
begin
  if length(coalesce(p_clave, '')) < 8 then
    raise exception 'La contraseña debe tener al menos 8 caracteres.' using errcode = 'P0400';
  end if;
  update usuarios
     set clave_hash = crypt(p_clave, gen_salt('bf', 10)),
         debe_cambiar_clave = p_temporal,
         version_sesion = version_sesion + 1
   where id = p_usuario;
  if not found then raise exception 'La cuenta no existe.' using errcode = 'P0002'; end if;
  return nfsim_estado_usuario(p_usuario);
end;
$$;

-- La persona cambia su propia contraseña. {"error": "actual" | "igual"} si no corresponde.
create function nfsim_cambiar_clave(p_usuario text, p_actual text, p_nueva text) returns jsonb
language plpgsql set search_path = public, extensions as $$
declare u usuarios%rowtype;
begin
  select * into u from usuarios where id = p_usuario;
  if not found or u.clave_hash is null or u.clave_hash <> crypt(coalesce(p_actual, ''), u.clave_hash) then
    return jsonb_build_object('error', 'actual');
  end if;
  if p_nueva = p_actual then return jsonb_build_object('error', 'igual'); end if;
  return nfsim_fijar_clave(p_usuario, p_nueva, false);
end;
$$;

-- Crea una cuenta con contraseña temporal.
create function nfsim_crear_usuario(p_nombre text, p_correo text, p_rut text, p_rol text,
                                    p_empresa text, p_local text, p_clave text) returns jsonb
language plpgsql set search_path = public as $$
declare v_id text;
begin
  insert into usuarios(nombre, correo, rut, rol, empresa_id, local_id, debe_cambiar_clave)
  values (btrim(p_nombre), lower(btrim(p_correo)), nfsim_rut(p_rut), p_rol::rol_usuario, p_empresa, p_local, true)
  returning id into v_id;
  return nfsim_fijar_clave(v_id, p_clave, true);
end;
$$;

-- Nuevo cliente en una sola transacción: empresa, su primer local y la cuenta del dueño.
create function nfsim_crear_cliente(p_empresa jsonb, p_local jsonb, p_dueno jsonb, p_clave text) returns jsonb
language plpgsql set search_path = public as $$
declare v_emp text;
begin
  insert into empresas(nombre, rut) values (btrim(p_empresa->>'nombre'), nfsim_rut(p_empresa->>'rut'))
  returning id into v_emp;
  insert into locales(id, nombre, direccion, mesas, empresa_id)
  values (p_local->>'id', btrim(p_local->>'nombre'), btrim(coalesce(p_local->>'direccion', '')),
          (p_local->>'mesas')::int, v_emp);
  return jsonb_build_object('empresa_id', v_emp, 'usuario',
    nfsim_crear_usuario(p_dueno->>'nombre', p_dueno->>'correo', p_dueno->>'rut', 'dueno', v_emp, null, p_clave));
end;
$$;

-- Demo en vivo: copia el local "demo-plantilla" con su carta y un historial de ejemplo.
-- Borra las demos vencidas (24 h) y limita las activas.
create function nfsim_crear_demo() returns text
language plpgsql set search_path = public as $$
declare
  v_id text := 'demo-' || substr(md5(gen_random_uuid()::text), 1, 8);
  v_ped text;
  i int;
begin
  delete from locales where es_demo and demo_expira < now();
  if (select count(*) from locales where es_demo and demo_expira is not null) >= 300 then
    raise exception 'La demo tiene muchas visitas en este momento. Intenta en unos minutos.' using errcode = 'P0409';
  end if;

  insert into locales(id, nombre, direccion, estado, mesas, es_demo, demo_expira)
  select v_id, nombre, direccion, 'abierto', mesas, true, now() + interval '24 hours'
    from locales where id = 'demo-plantilla';
  if not found then raise exception 'Falta el local demo-plantilla.' using errcode = 'P0002'; end if;

  insert into platos(local_id, nombre, precio, categoria, disponible, descripcion, orden)
  select v_id, nombre, precio, categoria, disponible, descripcion, orden from platos where local_id = 'demo-plantilla';

  for i in 1..9 loop
    insert into pedidos(local_id, mesa, estado, created_at, updated_at)
    values (v_id, 1 + floor(random() * 12)::int, 'entregado',
            now() - (i * 22 + floor(random() * 9)) * interval '1 minute',
            now() - (i * 22 - 12) * interval '1 minute')
    returning id into v_ped;
    insert into pedido_items(pedido_id, plato_id, cantidad)
    select v_ped, p.id, 1 + floor(random() * 2)::int
      from platos p where p.local_id = v_id order by random() limit 1 + floor(random() * 3)::int;
  end loop;

  insert into resenas(local_id, rating, comentario, created_at) values
    (v_id, 5, 'Pedir desde la mesa fue rapidísimo.', now() - interval '50 minutes'),
    (v_id, 4, 'Muy rico todo, el churrasco excelente.', now() - interval '2 hours'),
    (v_id, 5, '', now() - interval '3 hours');
  return v_id;
end;
$$;

revoke execute on function nfsim_rut(text) from public, anon, authenticated;
revoke execute on function nfsim_estado_usuario(text) from public, anon, authenticated;
revoke execute on function nfsim_login(text, text, text) from public, anon, authenticated;
revoke execute on function nfsim_fijar_clave(text, text, boolean) from public, anon, authenticated;
revoke execute on function nfsim_cambiar_clave(text, text, text) from public, anon, authenticated;
revoke execute on function nfsim_crear_usuario(text, text, text, text, text, text, text) from public, anon, authenticated;
revoke execute on function nfsim_crear_cliente(jsonb, jsonb, jsonb, text) from public, anon, authenticated;
revoke execute on function nfsim_crear_demo() from public, anon, authenticated;
