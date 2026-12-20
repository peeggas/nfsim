import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_SESION, leerSesion } from "./sesion";
import { repo } from "@/lib/data/repo";
import type { Sesion } from "@/types";
export { accesoAlLocal } from "./permisos";

/**
 * Sesión de la petición actual. Para las cuentas (no la mesa ni la demo) revisa en la base
 * que la cuenta siga activa y con la misma contraseña, y trae sus locales al día.
 */
export const getSesion = cache(async (): Promise<Sesion | null> => {
  const jar = await cookies();
  const s = await leerSesion(jar.get(COOKIE_SESION)?.value);
  if (!s) return null;
  if (s.rol === "cliente" || s.demo) return s;
  if (!s.usuario_id) return null;
  const u = await repo.estadoUsuario(s.usuario_id);
  if (!u || !u.activo || u.version_sesion !== s.version) return null;
  return {
    ...s,
    rol: u.rol,
    nombre: u.nombre,
    local_id: u.local_id,
    locales: u.locales,
    empresa_id: u.empresa_id,
    cambiarClave: u.debe_cambiar_clave || undefined,
  };
});

/** Para páginas privadas: sin sesión válida vuelve a /ingresar. */
export async function requerirSesion(): Promise<Sesion> {
  const s = await getSesion();
  if (!s) redirect("/ingresar?motivo=sesion");
  if (s.cambiarClave) redirect("/ingresar/clave");
  return s;
}

export async function hostActual() {
  return (await headers()).get("host");
}

/** https://nfsim.cl (o http://localhost:3000 en pruebas), para armar enlaces absolutos. */
export async function origenActual() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "nfsim.cl";
  const proto = h.get("x-forwarded-proto") ?? (/^(localhost|127\.0\.0\.1)/.test(host) ? "http" : "https");
  return `${proto}://${host}`;
}
