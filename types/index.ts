// Tipos compartidos del servidor de nfsim.cl.
// Las pantallas (portada, carta y panel Pro) son las de la Suite, en suite/src; la lógica de datos
// vive en Supabase (db/suite-funciones.sql).

export type ID = string;

// admin: NFSim, ve todos los clientes. dueno: su empresa y sus locales.
// cocina y mesero: un local. cliente: la persona en la mesa (no tiene cuenta).
export const ROLES = ["admin", "dueno", "cocina", "mesero", "cliente"] as const;
export type Rol = (typeof ROLES)[number];
export type RolCuenta = Exclude<Rol, "cliente">;

/** Lo que nfsim_login y nfsim_cambiar_clave devuelven de la cuenta. */
export interface EstadoUsuario {
  id: ID;
  nombre: string;
  rol: RolCuenta;
  correo: string | null;
  rut: string | null;
  empresa_id: ID | null;
  local_id: ID | null;
  activo: boolean;
  debe_cambiar_clave: boolean;
  version_sesion: number;
  locales: ID[];
}

/** Sesión firmada guardada en la cookie. */
export interface Sesion {
  rol: Rol;
  usuario_id: ID | null;
  nombre: string;
  local_id: ID | null;
  /** Locales de la demo (las cuentas reales los consultan en la base en cada petición). */
  locales: ID[];
  empresa_id: ID | null;
  mesa?: number;
  /** Visita de la demo en vivo: sin cuenta, solo su local temporal. */
  demo?: true;
  /** Clave temporal: debe crear su contraseña antes de seguir. */
  cambiarClave?: true;
  /** Versión de la contraseña con la que se abrió la sesión. */
  version?: number;
}
