// API de las pantallas de la Suite: POST /api/pro/<acción> con JSON.
// - login, logout y mypassword manejan la cookie de sesión aquí.
// - table es la carta del cliente en la mesa (sin cuenta).
// - El resto pasa a suite_api en Supabase, que revisa la cuenta, sus locales y su rol.
import { cookies } from "next/headers";
import { COOKIE_SESION, MAX_AGE, MAX_AGE_DEMO, codificarSesion, leerSesion, opcionesCookie } from "@/lib/auth/sesion";
import { ErrorSuite, rpc } from "@/lib/suite/base";
import type { EstadoUsuario, Sesion } from "@/types";

const ACCIONES = new Set([
  "login", "logout", "mypassword", "table", "session", "overview", "report", "advance", "edit", "product",
  "register", "branding", "account", "password", "active",
]);
/** Acciones que pueden traer una imagen (logo o foto de producto). */
const CON_IMAGEN = new Set(["register", "branding", "product", "edit"]);

const json = (status: number, data: unknown, extra?: HeadersInit) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...extra },
  });

function sesionDeCuenta(u: EstadoUsuario): Sesion {
  return {
    rol: u.rol, usuario_id: u.id, nombre: u.nombre, local_id: u.local_id, locales: [], empresa_id: u.empresa_id,
    version: u.version_sesion, cambiarClave: u.debe_cambiar_clave || undefined,
  };
}

async function guardarSesion(req: Request, s: Sesion | null) {
  const jar = await cookies();
  const host = req.headers.get("host");
  if (!s) {
    jar.set(COOKIE_SESION, "", { ...opcionesCookie(host), maxAge: 0 });
    return;
  }
  const edad = s.demo ? MAX_AGE_DEMO : MAX_AGE;
  jar.set(COOKIE_SESION, await codificarSesion(s, edad), opcionesCookie(host, edad));
}

function texto(v: unknown, max: number) {
  return typeof v === "string" ? v.slice(0, max) : "";
}

export async function POST(req: Request, ctx: { params: Promise<{ accion: string }> }) {
  const { accion } = await ctx.params;
  try {
    if (!ACCIONES.has(accion)) throw new ErrorSuite("Acción desconocida.", 404);
    // Solo la propia página puede llamar a la API: JSON, cabecera propia y nada entre sitios.
    if (
      !/^application\/json\b/i.test(req.headers.get("content-type") ?? "") ||
      req.headers.get("x-nfsim") !== "1" ||
      req.headers.get("sec-fetch-site") === "cross-site"
    ) {
      throw new ErrorSuite("Acceso no permitido.", 403);
    }
    const crudo = await req.text();
    if (crudo.length > (CON_IMAGEN.has(accion) ? 340_000 : 24_000)) throw new ErrorSuite("La imagen es demasiado grande.", 413);
    let b: Record<string, unknown>;
    try {
      b = crudo ? JSON.parse(crudo) : {};
    } catch {
      throw new ErrorSuite("Solicitud no válida.", 400);
    }
    if (!b || typeof b !== "object" || Array.isArray(b)) throw new ErrorSuite("Solicitud no válida.", 400);

    if (accion === "table") return json(200, await rpc("suite_mesa", { b }));

    if (accion === "login") {
      const r = await rpc<EstadoUsuario | { error: string }>("nfsim_login", {
        p_correo: texto(b.email, 190), p_rut: texto(b.rut, 20), p_clave: texto(b.password, 200),
      });
      if ("error" in r) {
        throw r.error === "bloqueado"
          ? new ErrorSuite("Demasiados intentos con este correo. Espera 15 minutos o escríbenos para recuperar el acceso.", 429)
          : new ErrorSuite("El correo, el RUT o la contraseña no coinciden.", 401);
      }
      await guardarSesion(req, sesionDeCuenta(r));
      return json(200, { ok: true, mustChange: r.debe_cambiar_clave });
    }

    if (accion === "logout") {
      await guardarSesion(req, null);
      return json(200, { ok: true });
    }

    const s = await leerSesion((await cookies()).get(COOKIE_SESION)?.value);
    if (!s || s.rol === "cliente" || (!s.demo && !s.usuario_id)) throw new ErrorSuite("Inicia sesión para consultar tu panel.", 401);

    if (accion === "mypassword") {
      if (s.demo) throw new ErrorSuite("La demo no tiene contraseña.", 403);
      const nueva = texto(b.password, 200);
      if (nueva.length < 10 || nueva.length > 128 || !nueva.trim()) throw new ErrorSuite("Usa una contraseña de 10 a 128 caracteres.", 400);
      const r = await rpc<EstadoUsuario | { error: string }>("nfsim_cambiar_clave", {
        p_usuario: s.usuario_id, p_actual: texto(b.current, 200), p_nueva: nueva,
      });
      if ("error" in r) {
        throw new ErrorSuite(r.error === "igual" ? "La contraseña nueva debe ser distinta de la actual." : "La contraseña actual no es correcta.", 400);
      }
      await guardarSesion(req, sesionDeCuenta(r));
      return json(200, { ok: true });
    }

    const ses = s.demo ? { demo: true, ls: s.locales } : { u: s.usuario_id, v: s.version ?? 0 };
    return json(200, await rpc("suite_api", { p_accion: accion, p_ses: ses, b }));
  } catch (e) {
    if (e instanceof ErrorSuite) {
      if (e.status === 401 && accion !== "login") await guardarSesion(req, null).catch(() => {});
      return json(e.status, { error: e.message });
    }
    console.error("api/pro", accion, e);
    return json(500, { error: "No se pudo procesar la solicitud. Vuelve a intentarlo." });
  }
}
