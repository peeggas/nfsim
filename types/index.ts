// Modelos de datos de NFSIM.cl.
// Los nombres de campo siguen las columnas de db/schema.sql (snake_case),
// así el paso a Supabase/PostgreSQL no obliga a mapear nada.

export type ID = string;
/** Fecha en ISO 8601 (timestamptz en PostgreSQL). */
export type ISODate = string;

// ---------------------------------------------------------------- Locales
export type EstadoLocal = "abierto" | "cerrado" | "pausado";

export interface Local {
  id: ID;
  nombre: string;
  direccion: string;
  estado: EstadoLocal;
  /** Número de mesas del local (para el estado de mesas del dashboard). */
  mesas: number;
}

// ---------------------------------------------------------------- Platos
export interface Plato {
  id: ID;
  local_id: ID;
  nombre: string;
  /** Precio en pesos chilenos, sin decimales. */
  precio: number;
  categoria: string;
  disponible: boolean;
  descripcion?: string;
}

// ---------------------------------------------------------------- Pedidos
export const ESTADOS_PEDIDO = ["pendiente", "cocinando", "listo", "entregado"] as const;
export type EstadoPedido = (typeof ESTADOS_PEDIDO)[number];

export interface Pedido {
  id: ID;
  local_id: ID;
  mesa: number;
  /** null cuando el pedido lo hace el cliente desde el QR. */
  mesero_id: ID | null;
  estado: EstadoPedido;
  created_at: ISODate;
  updated_at: ISODate;
}

export interface PedidoItem {
  id: ID;
  pedido_id: ID;
  plato_id: ID;
  cantidad: number;
  notas: string | null;
}

/** Pedido con sus ítems y los platos resueltos, como lo consumen las vistas. */
export interface PedidoDetalle extends Pedido {
  items: (PedidoItem & { plato: Pick<Plato, "id" | "nombre" | "precio" | "categoria"> })[];
  total: number;
}

// ---------------------------------------------------------------- Reseñas
export type Rating = 1 | 2 | 3 | 4 | 5;

export interface Resena {
  id: ID;
  local_id: ID;
  plato_id: ID | null;
  rating: Rating;
  comentario: string;
  created_at: ISODate;
}

// ---------------------------------------------------------------- Solicitudes de mesa
// Llamado al mesero y pedido de cuenta (botones del menú del cliente).
export type TipoSolicitud = "mesero" | "cuenta";

export interface SolicitudMesa {
  id: ID;
  local_id: ID;
  mesa: number;
  tipo: TipoSolicitud;
  atendida: boolean;
  created_at: ISODate;
}

// ---------------------------------------------------------------- Usuarios y roles
export const ROLES = ["admin", "cocina", "mesero", "cliente"] as const;
export type Rol = (typeof ROLES)[number];

export interface Usuario {
  id: ID;
  nombre: string;
  rol: Exclude<Rol, "cliente">;
  /** null para un admin/dueño con acceso a todos sus locales. */
  local_id: ID | null;
}

/** Sesión guardada en la cookie (mock). Con Supabase Auth sale del JWT. */
export interface Sesion {
  rol: Rol;
  usuario_id: ID | null;
  nombre: string;
  /** Local al que está limitado el rol. null solo para admin. */
  local_id: ID | null;
  /** Mesa del cliente que entró por QR. */
  mesa?: number;
}

// ---------------------------------------------------------------- Vistas derivadas
export type EstadoMesa = "libre" | "ocupada" | "atencion";

export interface MesaResumen {
  numero: number;
  estado: EstadoMesa;
  pedidosActivos: number;
  solicitudes: TipoSolicitud[];
  /** Hora del pedido o solicitud más antigua aún abierta. */
  desde: ISODate | null;
}

export interface PlatoRanking {
  plato: Plato;
  unidades: number;
  ingresos: number;
}

export interface ResumenLocal {
  local: Local;
  ventasHoy: number;
  pedidosHoy: number;
  ticketPromedio: number;
  pedidosPorEstado: Record<EstadoPedido, number>;
  mesas: MesaResumen[];
  topPlatos: PlatoRanking[];
  ratingPromedio: number | null;
  totalResenas: number;
  solicitudesAbiertas: number;
}

/** Cuerpo del POST para crear un pedido. */
export interface NuevoPedidoInput {
  mesa: number;
  items: { plato_id: ID; cantidad: number; notas?: string | null }[];
}
