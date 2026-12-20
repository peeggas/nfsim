# NFSIM.cl

Plataforma gastronómica multi-sucursal: landing, carta por mesa (NFC/QR), cocina (KDS), meseros, reseñas y analítica.
Next.js 16 (App Router) + TypeScript + Tailwind CSS 4. Los datos viven en Supabase (o en memoria si no hay variables de Supabase).

## Probar en local

```bash
npm install
npm run dev          # http://localhost:3000
```

Entra en `/login` y elige una cuenta de prueba (admin, cocina, mesero) o abre la carta de una mesa:
`/locales/casa-oliva/menu?mesa=4`.

Para producción: `npm run build && npm start`.

## Rutas (todas en nfsim.cl)

| Ruta | Pantalla | Quién entra |
|---|---|---|
| `/` | Landing pública (la de siempre, con botón Ingresar) | Todos |
| `/demo` | Demo interactiva | Todos |
| `/login` | Ingreso con cuentas de prueba | Todos |
| `/locales` | DASHBOARD - LOCALES: resumen multi-sucursal | Admin |
| `/locales/[localId]` | DASHBOARD: ventas, pedidos activos, mesas | Admin |
| `/locales/[localId]/cocina` | COCINA: KDS Pendiente → Cocinando → Listo | Admin, Cocina |
| `/locales/[localId]/mesero` | MESERO: toma de pedidos, avisos y entregas | Admin, Mesero |
| `/locales/[localId]/menu` | MENU: gestión (admin), carta QR (cliente), consulta (mesero) | Admin, Mesero, Cliente |
| `/locales/[localId]/menu/pedidos` | Pedidos: historial (admin) o seguimiento de la mesa (cliente) | Admin, Cliente |
| `/locales/[localId]/menu/resenas` | RESEÑAS: listado y envío de 1 a 5 estrellas | Admin, Cliente |
| `/locales/[localId]/menu/platos-top` | PLATOS - TOP: ranking (ingresos solo para admin) | Admin, Cliente |
| `/locales/[localId]/pro` | Panel NFSim Pro (archivo original) | Admin |
| `/locales/cafe-meridiano/carta` | Carta original de Café Meridiano | Todos |
| `/locales/cafe-meridiano/sala` | Sala original (requiere `CAFE_STAFF_KEY`) | Con clave |

`proxy.ts` aplica los permisos (`lib/auth/permisos.ts`): sin sesión manda a `/login`, y si un rol abre una
ruta que no le corresponde lo devuelve a su pantalla de inicio. El layout de cada local muestra solo las
pestañas de su rol, y las rutas de API vuelven a revisar el rol antes de cada cambio.

## Árbol del proyecto

```
nfsim-app/
├── proxy.ts                         # control de acceso por rol (antes "middleware")
├── next.config.ts                   # URLs limpias para las páginas HTML existentes
├── types/index.ts                   # Local, Plato, Pedido, PedidoItem, Resena, Usuario, Sesion…
├── db/schema.sql                    # esquema PostgreSQL/Supabase de referencia
├── lib/
│   ├── mock/data.ts                 # datos de prueba (3 locales, cartas, pedidos, reseñas)
│   ├── data/store.ts                # interfaz Repositorio + implementación en memoria
│   ├── data/queries.ts              # resumen del dashboard y ranking de platos
│   ├── auth/{sesion,permisos,servidor}.ts
│   ├── api.ts · cliente-api.ts · format.ts · cafeteria.ts
├── hooks/usePolling.ts              # "tiempo real" por consulta cada 4 s (luego: Supabase Realtime)
├── components/                      # BarraSuperior, NavLocal, AutoRefresh, ui (Badge, Stat…)
├── app/
│   ├── layout.tsx · globals.css · not-found.tsx
│   ├── login/{page.tsx,actions.ts} · logout/route.ts
│   ├── locales/page.tsx                              # DASHBOARD - LOCALES
│   ├── locales/[localId]/layout.tsx                  # navegación según rol
│   ├── locales/[localId]/page.tsx                    # DASHBOARD
│   ├── locales/[localId]/cocina/{page,KitchenBoard}.tsx
│   ├── locales/[localId]/mesero/{page,WaiterPanel}.tsx
│   ├── locales/[localId]/menu/{page,MenuAdmin,MenuPublico}.tsx
│   ├── locales/[localId]/menu/pedidos/{page,PedidosMesa}.tsx
│   ├── locales/[localId]/menu/resenas/{page,ResenaForm}.tsx
│   ├── locales/[localId]/menu/platos-top/page.tsx
│   ├── api/locales/[localId]/{pedidos,resenas,solicitudes}/route.ts
│   ├── api/locales/[localId]/platos/[platoId]/route.ts
│   ├── api/pedidos/[pedidoId]/route.ts               # cambio de estado (con reglas por rol)
│   ├── api/solicitudes/[solicitudId]/route.ts
│   └── service/{route.ts,staff/route.ts}             # compatibilidad con la carta de Café Meridiano
└── public/
    ├── landing.html · demo.html                      # páginas existentes, servidas en / y /demo
    └── static/{pro,cafeteria,sala}.html
```

## API

| Método | Ruta | Uso |
|---|---|---|
| GET/POST | `/api/locales/:localId/pedidos` | Listar (`?estados=pendiente,cocinando&mesa=4`) y crear pedidos |
| PATCH | `/api/pedidos/:id` | Cambiar estado. Cocina: pendiente→cocinando→listo. Mesero: listo→entregado |
| PATCH | `/api/locales/:localId/platos/:platoId` | Marcar plato disponible o agotado (admin) |
| GET/POST | `/api/locales/:localId/resenas` | Reseñas de 1 a 5 estrellas |
| GET/POST | `/api/locales/:localId/solicitudes` | Llamar al mesero o pedir la cuenta |
| PATCH | `/api/solicitudes/:id` | Marcar aviso como atendido |
| POST | `/service` | Formato del service.py original: la carta de Café Meridiano envía aquí |

## Cómo se unieron los archivos

- **index.html** → `/`. Se agregó el botón "Ingresar" y los enlaces apuntan a `/demo`.
- **demo.html** → `/demo`, sin cambios aparte de los enlaces.
- **NFSim-Pro.html** → `/locales/[localId]/pro`. Usa sus propios datos de ejemplo (Casa Oliva). Para
  conectarlo con datos reales espera `/api/admin/servicio` y `/api/admin/pro` cuando se sirve en `/pro`.
- **cafeteria.zip** → la carta es `/locales/cafe-meridiano/carta` y sus pedidos entran por `/service` a la
  misma cocina y vista de mesero que el resto. `service.py` ya no hace falta.

## Supabase

El proyecto **NFSIm** (`fknozqmypdocdlytywkw`) ya tiene el esquema (`db/schema.sql`) y los datos de prueba
(`db/seed.sql`). Para que la app lo use, crea `.env.local` a partir de `.env.example`:

```
SUPABASE_URL=https://fknozqmypdocdlytywkw.supabase.co
SUPABASE_SECRET_KEY=<clave secreta de Project Settings > API Keys>
```

Sin esas variables la app vuelve a los datos en memoria (`lib/data/store.ts`); con ellas usa
`lib/data/supabase.ts`. La elección está en `lib/data/repo.ts`.

- Las tablas tienen RLS activo y ninguna política: nadie las lee directo desde el navegador. La app las
  usa solo desde el servidor con la clave secreta, y los permisos por rol están en las rutas de API.
- Los pedidos se crean con la función `crear_pedido` (una transacción, con las mismas validaciones).
- Los pedidos de prueba tienen fecha del 18 y 19 de diciembre de 2026: el resumen "de hoy" se vacía al día siguiente.

Pendiente: Supabase Auth en lugar de la cookie de prueba (`lib/auth/sesion.ts`), políticas RLS por rol y
Supabase Realtime en lugar de `usePolling`.

## Despliegue en nfsim.cl

Necesita un servidor Node (las rutas de API y el control de acceso no funcionan como sitio estático):
Vercel, un VPS con `npm start`, o Cloudflare Workers con OpenNext. Apunta el dominio `nfsim.cl` al despliegue.

## Publicación en Cloudflare (nfsim.cl)

Todo el sitio (landing, demo y aplicación) se publica en el Worker `nfsim` con
[OpenNext](https://opennext.js.org/cloudflare). Cada cambio en `main` se publica solo:
Cloudflare ejecuta `npx wrangler deploy`, que antes compila con `npx opennextjs-cloudflare build`
(ver `build.command` en `wrangler.jsonc`).

- Secretos del Worker (Cloudflare → Workers → nfsim → Settings → Variables and Secrets):
  `SUPABASE_SECRET_KEY` y `CAFE_STAFF_KEY`, ambos como tipo **Secret**.
- `SUPABASE_URL` está en `wrangler.jsonc` porque no es secreta.
- Sin `SUPABASE_SECRET_KEY` la aplicación usa datos de prueba en memoria, que en Cloudflare
  no se comparten entre servidores: no sirve para uso real.
- Probar como en Cloudflare: `npm run preview` (requiere `.dev.vars` con las mismas claves).

## Cuentas e inicio de sesión

- `/ingresar`: RUT (de la empresa o personal), correo y contraseña. Página aparte de la landing.
- Roles: **admin** (NFSim, ve todos los clientes), **dueño** (su empresa y sus locales),
  **cocina** y **mesero** (un local). El cliente en la mesa entra por QR, sin cuenta.
- El admin crea clientes en `/admin`: empresa (RUT), primer local y cuenta del dueño con una
  **clave temporal** que se muestra una sola vez. Al entrar, la persona crea su propia contraseña.
- El dueño crea las cuentas de su cocina y meseros en `/locales/<local>/equipo`.
- Contraseñas: bcrypt dentro de Supabase (`db/cuentas.sql`). Ocho intentos fallidos bloquean el
  correo por 15 minutos. Cambiar la contraseña o desactivar una cuenta cierra sus sesiones.
- La sesión es una cookie firmada (HMAC) con `NFSIM_SESSION_SECRET` o, si no existe, con
  `SUPABASE_SECRET_KEY`.
- Modo de prueba (sin Supabase, solo en `npm run dev` o con `NFSIM_MODO_PRUEBA=1`):
  todas las cuentas usan la contraseña `prueba1234`. En producción sin Supabase nadie puede entrar.
  Admin: RUT 12.345.678-5, `admin@nfsim.test`. Dueña de Grupo Oliva: RUT 76.354.771-K,
  `paula@grupooliva.test`.

## Demo en vivo

- `/demo/panel` crea un local de demo solo para esa visita (copia de `demo-plantilla`, con
  ventas de ejemplo) y abre su dashboard. Se borra a las 24 horas.
- El QR del panel abre `/demo?d=<local>&mesa=4`: el menú de la demo envía pedidos, llamados al
  mesero y cuentas a ese local (`/api/demo/<local>/evento`). Los platos de la cinta y la órbita
  se agregan a la carta de la demo cuando se piden.
