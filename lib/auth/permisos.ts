// Quién puede ver qué. Lo usan el proxy (bloquea rutas), los layouts (arman el menú)
// y las rutas de API y acciones (bloquean cambios).
import type { Rol, Sesion } from "@/types";

export type Seccion =
  | "locales" | "dashboard" | "cocina" | "mesero" | "menu"
  | "pedidos" | "resenas" | "platos-top" | "equipo" | "pro";

const GESTION: Seccion[] = ["locales", "dashboard", "cocina", "mesero", "menu", "pedidos", "resenas", "platos-top", "equipo", "pro"];

export const PERMISOS: Record<Rol, Seccion[]> = {
  admin: GESTION,
  dueno: GESTION,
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
  equipo: "/equipo",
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
  equipo: "Equipo",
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
  // Subrutas desconocidas: se tratan como el dashboard del local.
  return { seccion: entrada ? entrada[0] : "dashboard", localId };
}

/** Admin de NFSim o dueño: administran locales (carta, equipo, dashboard). */
export const esGestor = (s: Sesion | null) => !!s && (s.rol === "admin" || s.rol === "dueno");

/** El local está dentro de lo que esta sesión puede ver. */
export function accesoAlLocal(s: Sesion | null, localId: string): boolean {
  if (!s) return false;
  if (s.rol === "admin") return true;
  if (s.rol === "dueno") return s.locales.includes(localId);
  return s.local_id === localId;
}

export function puede(sesion: Sesion | null, seccion: Seccion, localId?: string): boolean {
  if (!sesion) return false;
  if (!PERMISOS[sesion.rol].includes(seccion)) return false;
  if (seccion === "locales") return esGestor(sesion);
  if (seccion === "equipo" && sesion.demo) return false;
  return !!localId && accesoAlLocal(sesion, localId);
}

export function inicioDe(sesion: Sesion): string {
  if (sesion.rol === "admin") return "/locales";
  if (sesion.rol === "dueno") return sesion.locales.length === 1 ? rutaDe(sesion.locales[0], "dashboard") : "/locales";
  if (!sesion.local_id) return "/ingresar";
  const primera = PERMISOS[sesion.rol][0] as Exclude<Seccion, "locales">;
  return rutaDe(sesion.local_id, primera);
}

/** Acciones de la API (además, siempre se revisa accesoAlLocal). */
export const PUEDE_ACCION = {
  crearPedido: (s: Sesion | null) => !!s && ["admin", "dueno", "mesero", "cliente"].includes(s.rol),
  cambiarEstado: (s: Sesion | null) => !!s && ["admin", "dueno", "cocina", "mesero"].includes(s.rol),
  editarCarta: (s: Sesion | null) => esGestor(s),
  atenderSolicitud: (s: Sesion | null) => !!s && ["admin", "dueno", "mesero"].includes(s.rol),
  verOperacion: (s: Sesion | null) => !!s && ["admin", "dueno", "cocina", "mesero"].includes(s.rol),
};
