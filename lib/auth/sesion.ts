// Sesión de prueba guardada en una cookie (sin firma: solo para el esqueleto).
// Al conectar Supabase Auth, la sesión sale del JWT y el rol/local de la tabla usuarios.
import type { Rol, Sesion } from "@/types";
import { ROLES } from "@/types";

export const COOKIE_SESION = "nfsim_sesion";
export const MAX_AGE = 60 * 60 * 12; // 12 horas, un turno.

export function codificarSesion(s: Sesion): string {
  return encodeURIComponent(JSON.stringify(s));
}

export function leerSesion(valor: string | undefined | null): Sesion | null {
  if (!valor) return null;
  try {
    const s = JSON.parse(decodeURIComponent(valor)) as Partial<Sesion>;
    if (!s || !ROLES.includes(s.rol as Rol) || typeof s.nombre !== "string") return null;
    if (s.rol !== "admin" && typeof s.local_id !== "string") return null;
    return {
      rol: s.rol as Rol,
      usuario_id: s.usuario_id ?? null,
      nombre: s.nombre,
      local_id: s.local_id ?? null,
      mesa: typeof s.mesa === "number" ? s.mesa : undefined,
    };
  } catch {
    return null;
  }
}
