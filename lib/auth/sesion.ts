// Sesión firmada (HMAC-SHA256) en una cookie httpOnly. Funciona igual en el proxy y en el servidor.
// La clave de firma sale de NFSIM_SESSION_SECRET o, si no existe, de SUPABASE_SECRET_KEY.
// Sin ninguna de las dos (modo de prueba en memoria) se usa una clave fija de desarrollo.
import type { Rol, Sesion } from "@/types";
import { ROLES } from "@/types";

export const COOKIE_SESION = "nfsim_sesion";
export const MAX_AGE = 60 * 60 * 12; // 12 horas, un turno.
export const MAX_AGE_DEMO = 60 * 60 * 24;

type Carga = {
  r: Rol; u: string | null; n: string; l: string | null; ls: string[]; e: string | null;
  m?: number; d?: 1; cc?: 1; v?: number; x: number;
};

const enc = new TextEncoder();
let claveCache: { secreto: string; key: Promise<CryptoKey> } | null = null;

function clave(): Promise<CryptoKey> {
  const secreto = process.env.NFSIM_SESSION_SECRET || process.env.SUPABASE_SECRET_KEY ||
    (process.env.NODE_ENV !== "production" || process.env.NFSIM_MODO_PRUEBA === "1" ? "nfsim-solo-desarrollo" : "");
  // En producción sin clave secreta no se firman ni se aceptan sesiones.
  if (!secreto) return Promise.reject(new Error("Falta NFSIM_SESSION_SECRET o SUPABASE_SECRET_KEY."));
  if (claveCache?.secreto !== secreto) {
    claveCache = {
      secreto,
      key: crypto.subtle.importKey("raw", enc.encode(`nfsim-sesion-v1:${secreto}`), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]),
    };
  }
  return claveCache.key;
}

function aB64(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function deB64(txt: string): Uint8Array<ArrayBuffer> {
  const s = atob(txt.replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

export async function codificarSesion(s: Sesion, maxAge = MAX_AGE): Promise<string> {
  const c: Carga = {
    r: s.rol, u: s.usuario_id, n: s.nombre, l: s.local_id, ls: s.locales, e: s.empresa_id,
    x: Math.floor(Date.now() / 1000) + maxAge,
  };
  if (s.mesa !== undefined) c.m = s.mesa;
  if (s.demo) c.d = 1;
  if (s.cambiarClave) c.cc = 1;
  if (s.version !== undefined) c.v = s.version;
  const cuerpo = aB64(enc.encode(JSON.stringify(c)));
  const firma = new Uint8Array(await crypto.subtle.sign("HMAC", await clave(), enc.encode(cuerpo)));
  return `${cuerpo}.${aB64(firma)}`;
}

export async function leerSesion(valor: string | undefined | null): Promise<Sesion | null> {
  if (!valor || valor.length > 4096) return null;
  const [cuerpo, firma] = valor.split(".");
  if (!cuerpo || !firma) return null;
  try {
    const ok = await crypto.subtle.verify("HMAC", await clave(), deB64(firma), enc.encode(cuerpo));
    if (!ok) return null;
    const c = JSON.parse(new TextDecoder().decode(deB64(cuerpo))) as Carga;
    if (!c || typeof c.x !== "number" || c.x < Date.now() / 1000) return null;
    if (!ROLES.includes(c.r) || typeof c.n !== "string" || !Array.isArray(c.ls)) return null;
    return {
      rol: c.r,
      usuario_id: c.u ?? null,
      nombre: c.n,
      local_id: c.l ?? null,
      locales: c.ls,
      empresa_id: c.e ?? null,
      mesa: typeof c.m === "number" ? c.m : undefined,
      demo: c.d === 1 || undefined,
      cambiarClave: c.cc === 1 || undefined,
      version: typeof c.v === "number" ? c.v : undefined,
    };
  } catch {
    return null;
  }
}

/** Cookie segura salvo en localhost (pruebas locales por http). */
export function opcionesCookie(host: string | null, maxAge = MAX_AGE) {
  const local = !host || /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
  return { httpOnly: true, sameSite: "lax" as const, path: "/", maxAge, secure: !local };
}
