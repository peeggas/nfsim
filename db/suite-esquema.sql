-- NFSim Suite sobre Supabase (migración "nfsim_suite_esquema").
-- Las pantallas de la Suite (portada, carta, panel Pro) hablan con /api/pro/<acción> en el servidor,
-- y el servidor llama a suite_api(...) con la clave secreta. Toda la lógica y los permisos viven aquí.
-- Errores: código PT<estado HTTP> (PT400, PT401, PT403, PT404, PT409, PT429) y mensaje para la persona.

-- Locales: datos que muestra la Suite.
alter table locales
  add column if not exists tipo text not null default 'Restaurante',
  add column if not exists comuna text not null default '',
  add column if not exists plan text not null default 'Pro',
  add column if not exists marca jsonb not null default '{}'::jsonb,
  add column if not exists perfil smallint; -- 0 = datos de ejemplo de cafetería (solo demos)

-- Platos: nombre en tres idiomas, categoría de la Suite, foto y referencia a las fotos incluidas.
alter table platos
  add column if not exists nombres jsonb,
  add column if not exists grupo smallint not null default 6,
  add column if not exists foto text not null default '',
  add column if not exists ref text;
create unique index if not exists platos_ref_uq on platos(local_id, ref) where ref is not null;

-- Cartas iniciales que se copian al crear un local.
create table if not exists plantillas_carta (
  plantilla text not null,
  orden int not null,
  ref text not null,
  nombres jsonb not null,
  precio int not null,
  grupo smallint not null,
  primary key (plantilla, orden)
);
alter table plantillas_carta enable row level security;

-- Actividad de las mesas: pedidos (order), llamados al mesero (call) y solicitudes de cuenta (bill).
create table if not exists actividad (
  id bigint generated always as identity primary key,
  local_id text not null references locales(id) on delete cascade,
  mesa text not null check (mesa ~ '^[0-9]{2}$'),
  visita text not null,
  tipo text not null check (tipo in ('order', 'call', 'bill')),
  estado smallint not null default 0 check (estado between 0 and 3),
  creado timestamptz not null default now(),
  listo timestamptz,
  items jsonb not null default '[]'::jsonb,
  solicitud text not null,
  en_vivo boolean not null default true,
  unique (visita, solicitud)
);
create index if not exists actividad_local_idx on actividad(local_id, id desc);
create index if not exists actividad_visita_idx on actividad(visita, id);
create index if not exists actividad_creado_idx on actividad(local_id, creado);
alter table actividad enable row level security;

-- Logos y fotos de productos (WebP o PNG ya reducidos en el navegador, máximo ~240 KB).
create table if not exists medios (
  id text primary key,
  local_id text not null references locales(id) on delete cascade,
  tipo text not null check (tipo in ('webp', 'png')),
  datos bytea not null,
  created_at timestamptz not null default now()
);
create index if not exists medios_local_idx on medios(local_id);
alter table medios enable row level security;
