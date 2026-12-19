// Quién puede ver qué. Lo usan el proxy (bloquea rutas), el layout (arma el menú)
// y las rutas de API (bloquean acciones).
import type { Rol, Sesion } from "@/types";

export type Seccion =
  | "locales" | "dashboard" | "cocina" | "mesero" | "menu"
  | "pedidos" | "resenas" | "platos-top" | "pro";

export const PERMISOS: Record<Rol, Seccion[]> = {
  admin: ["locales", "dashboard", "cocina", "mesero", "menu", "pedidos", "resenas", "platos-top", "pro"],
  cocina: ["cocina"],
  mesero: ["mesero", "menu"],
  cliente: ["menu", "pedidos", "resenas", "platos-top"],
};

/** Rutas de cada sección dentro de /locales/[localId]. */
export const RUTA_SECCION: Record<Exclude<Seccion, "locales">, string> = {
  dashboard: "",
  cocina: "/cocina",
  mesero: "/mesero",
  menu: "/menu",
  pedidos: "/menu/pedidos",
  resenas: "/menu/resenas",
  "platos-top": "/menu/platos-top",
  pro: "/pro",
};

export const TITULO_SECCION: Record<Seccion, string> = {
  locales: "Locales",
  dashboard: "Dashboard",
  cocina: "Cocina",
  mesero: "Mesero",
  menu: "Menú",
  pedidos: "Pedidos",
  resenas: "Reseñas",
  "platos-top": "Platos top",
  pro: "NFSim Pro",
};

export function rutaDe(localId: string, seccion: Exclude<Seccion, "locales">) {
  return `/locales/${localId}${RUTA_SECCION[seccion]}`;
}

/** Interpreta una ruta de la app. null si no es una ruta protegida. */
export function seccionDeRuta(pathname: string): { seccion: Seccion; localId?: string } | null {
  const partes = pathname.replace(/\/+$/, "").split("/").filter(Boolean);
  if (partes[0] !== "locales") return null;
  if (partes.length === 1) return { seccion: "locales" };
  const localId = partes[1];
  const resto = "/" + partes.slice(2).join("/");
  const entrada = (Object.entries(RUTA_SECCION) as [Exclude<Seccion, "locales">, string][])
    .find(([, ruta]) => (ruta || "/") === resto);
  // Subrutas desconocidas: se tratan como el dashboard del local (solo admin).
  return { seccion: entrada ? entrada[0] : "dashboard", localId };
}

export function puede(sesion: Sesion | null, seccion: Seccion, localId?: string): boolean {
  if (!sesion) return false;
  if (!PERMISOS[sesion.rol].includes(seccion)) return false;
  if (sesion.rol === "admin") return true;
  return !!localId && localId === sesion.local_id;
}

export function inicioDe(sesion: Sesion): string {
  if (sesion.rol === "admin" || !sesion.local_id) return "/locales";
  const primera = PERMISOS[sesion.rol][0] as Exclude<Seccion, "locales">;
  return rutaDe(sesion.local_id, primera);
}

/** Acciones de la API. */
export const PUEDE_ACCION = {
  crearPedido: (s: Sesion | null) => !!s && ["admin", "mesero", "cliente"].includes(s.rol),
  cambiarEstado: (s: Sesion | null) => !!s && ["admin", "cocina", "mesero"].includes(s.rol),
  editarCarta: (s: Sesion | null) => s?.rol === "admin",
  atenderSolicitud: (s: Sesion | null) => !!s && ["admin", "mesero"].includes(s.rol),
  verOperacion: (s: Sesion | null) => !!s && ["admin", "cocina", "mesero"].includes(s.rol),
};
