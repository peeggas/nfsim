-- Esquema de NFSIM.cl para PostgreSQL / Supabase (aplicado como migración "nfsim_esquema").
-- Coincide con types/index.ts. Los ids son texto: los datos de prueba usan ids legibles
-- (casa-oliva, ped-1001) y los nuevos registros reciben un UUID.
--
-- Seguridad: RLS activo en todas las tablas y sin políticas para anon/authenticated.
-- La app lee y escribe solo desde el servidor (rutas de API de Next) con la clave secreta,
-- y ahí aplica los permisos por rol. Cuando se conecte Supabase Auth se agregan políticas.

create extension if not exists "pgcrypto";

create type estado_local   as enum ('abierto', 'cerrado', 'pausado');
create type estado_pedido  as enum ('pendiente', 'cocinando', 'listo', 'entregado');
create type rol_usuario    as enum ('admin', 'cocina', 'mesero');
create type tipo_solicitud as enum ('mesero', 'cuenta');

create table locales (
  id         text primary key,                 -- slug de la URL: /locales/casa-oliva
  nombre     text not null,
  direccion  text not null,
  estado     estado_local not null default 'abierto',
  mesas      integer not null default 10 check (mesas between 1 and 999),
  created_at timestamptz not null default now()
);

create table usuarios (
  id         text primary key default gen_random_uuid()::text, -- con Supabase Auth: auth.users.id
  nombre     text not null,
  rol        rol_usuario not null,
  local_id   text references locales(id) on delete cascade,    -- null = dueño con todos los locales
  created_at timestamptz not null default now()
);

create table platos (
  id          text primary key default gen_random_uuid()::text,
  local_id    text not null references locales(id) on delete cascade,
  nombre      text not null,
  precio      integer not null check (precio >= 0),   -- CLP sin decimales
  categoria   text not null,
  disponible  boolean not null default true,
  descripcion text,
  orden       integer not null default 0,
  created_at  timestamptz not null default now()
);
create index platos_local_idx on platos(local_id, orden);

create table pedidos (
  id         text primary key default gen_random_uuid()::text,
  local_id   text not null references locales(id) on delete cascade,
  mesa       integer not null check (mesa between 1 and 999),
  mesero_id  text references usuarios(id) on delete set null,  -- null = pedido del cliente por QR
  estado     estado_pedido not null default 'pendiente',
  id_externo text unique,                                      -- reintentos del menú QR no duplican
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index pedidos_local_estado_idx on pedidos(local_id, estado, created_at desc);

create table pedido_items (
  id        text primary key default gen_random_uuid()::text,
  pedido_id text not null references pedidos(id) on delete cascade,
  plato_id  text not null references platos(id),
  cantidad  integer not null check (cantidad between 1 and 50),
  notas     text
);
create index pedido_items_pedido_idx on pedido_items(pedido_id);
create index pedido_items_plato_idx on pedido_items(plato_id);

create table resenas (
  id         text primary key default gen_random_uuid()::text,
  local_id   text not null references locales(id) on delete cascade,
  plato_id   text references platos(id) on delete set null,   -- opcional
  rating     smallint not null check (rating between 1 and 5),
  comentario text not null default '',
  created_at timestamptz not null default now()
);
create index resenas_local_idx on resenas(local_id, created_at desc);
create index resenas_plato_idx on resenas(plato_id);

create table solicitudes_mesa (
  id         text primary key default gen_random_uuid()::text,
  local_id   text not null references locales(id) on delete cascade,
  mesa       integer not null,
  tipo       tipo_solicitud not null,
  atendida   boolean not null default false,
  created_at timestamptz not null default now()
);
create index solicitudes_local_idx on solicitudes_mesa(local_id, atendida, created_at);
-- Una sola solicitud abierta por mesa y tipo.
create unique index solicitudes_abierta_uq on solicitudes_mesa(local_id, mesa, tipo) where not atendida;

create index usuarios_local_idx on usuarios(local_id);
create index pedidos_mesero_idx on pedidos(mesero_id);

alter table locales          enable row level security;
alter table usuarios         enable row level security;
alter table platos           enable row level security;
alter table pedidos          enable row level security;
alter table pedido_items     enable row level security;
alter table resenas          enable row level security;
alter table solicitudes_mesa enable row level security;

-- Pedido con sus ítems y total, como lo usan las vistas.
create view pedidos_detalle with (security_invoker = true) as
select pe.*,
       coalesce(sum(i.cantidad * p.precio), 0)::integer as total,
       coalesce(jsonb_agg(jsonb_build_object(
         'id', i.id, 'pedido_id', i.pedido_id, 'plato_id', i.plato_id, 'cantidad', i.cantidad, 'notas', i.notas,
         'plato', jsonb_build_object('id', p.id, 'nombre', p.nombre, 'precio', p.precio, 'categoria', p.categoria)
       ) order by i.id) filter (where i.id is not null), '[]'::jsonb) as items
from pedidos pe
left join pedido_items i on i.pedido_id = pe.id
left join platos p on p.id = i.plato_id
group by pe.id;

-- Crea un pedido y sus ítems en una sola transacción, con las mismas validaciones que la app.
create or replace function crear_pedido(p_local text, p_mesa integer, p_items jsonb, p_mesero text default null, p_externo text default null)
returns text
language plpgsql
set search_path = public
as $$
declare
  v_local locales%rowtype;
  v_id text;
  v_item jsonb;
  v_plato platos%rowtype;
begin
  if p_externo is not null then
    select id into v_id from pedidos where id_externo = p_externo;
    if found then return v_id; end if;
  end if;

  select * into v_local from locales where id = p_local;
  if not found then raise exception 'El local no existe.' using errcode = 'P0002'; end if;
  if v_local.estado <> 'abierto' then raise exception 'El local no está recibiendo pedidos.' using errcode = 'P0409'; end if;
  if p_mesa is null or p_mesa < 1 or p_mesa > v_local.mesas then
    raise exception 'La mesa debe estar entre 1 y %.', v_local.mesas using errcode = 'P0400';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'El pedido no tiene platos.' using errcode = 'P0400';
  end if;
  if jsonb_array_length(p_items) > 40 then raise exception 'El pedido tiene demasiados platos.' using errcode = 'P0400'; end if;

  insert into pedidos(local_id, mesa, mesero_id, id_externo) values (p_local, p_mesa, p_mesero, p_externo) returning id into v_id;

  for v_item in select * from jsonb_array_elements(p_items) loop
    select * into v_plato from platos where id = v_item->>'plato_id' and local_id = p_local;
    if not found then raise exception 'Uno de los platos no existe en esta carta.' using errcode = 'P0400'; end if;
    if not v_plato.disponible then raise exception '% está agotado.', v_plato.nombre using errcode = 'P0409'; end if;
    if (v_item->>'cantidad')::int not between 1 and 50 then raise exception 'Cantidad no válida.' using errcode = 'P0400'; end if;
    insert into pedido_items(pedido_id, plato_id, cantidad, notas)
    values (v_id, v_plato.id, (v_item->>'cantidad')::int, nullif(left(btrim(coalesce(v_item->>'notas', '')), 140), ''));
  end loop;
  return v_id;
end;
$$;

-- Ranking de platos (PLATOS - TOP).
create view platos_top with (security_invoker = true) as
select p.local_id, p.id as plato_id, p.nombre, p.categoria,
       sum(i.cantidad)::integer            as unidades,
       sum(i.cantidad * p.precio)::integer as ingresos
from pedido_items i
join platos p on p.id = i.plato_id
group by p.local_id, p.id, p.nombre, p.categoria;

-- Solo el servidor (clave secreta) ejecuta la función.
revoke execute on function crear_pedido(text, integer, jsonb, text, text) from public, anon, authenticated;

-- Tiempo real para cocina y mesero (cuando se use Supabase Realtime):
-- alter publication supabase_realtime add table pedidos, solicitudes_mesa;
