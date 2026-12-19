// Control de acceso por rol para /locales/**.
// - Sin sesión: va a /login.
// - Un QR con ?mesa=N abre la carta como cliente de esa mesa, sin login.
// - Una ruta que el rol no puede ver: vuelve a la pantalla de inicio de su rol.
import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_SESION, MAX_AGE, codificarSesion, leerSesion } from "@/lib/auth/sesion";
import { PERMISOS, inicioDe, puede, seccionDeRuta } from "@/lib/auth/permisos";

/** Páginas del local abiertas a todos (la carta de Café Meridiano y su sala con clave). */
const PUBLICAS = /^\/locales\/[^/]+\/(carta|sala)\/?$/;

export function proxy(req: NextRequest) {
  const { pathname, searchParams } = req.nextUrl;
  if (PUBLICAS.test(pathname)) return NextResponse.next();

  const ruta = seccionDeRuta(pathname);
  if (!ruta) return NextResponse.next();
  let sesion = leerSesion(req.cookies.get(COOKIE_SESION)?.value);

  // Entrada por QR: /locales/casa-oliva/menu?mesa=7
  const mesa = Number(searchParams.get("mesa"));
  if (
    ruta.localId &&
    PERMISOS.cliente.includes(ruta.seccion) &&
    Number.isInteger(mesa) && mesa >= 1 && mesa <= 999 &&
    (!sesion || sesion.rol === "cliente")
  ) {
    sesion = { rol: "cliente", usuario_id: null, nombre: `Mesa ${mesa}`, local_id: ruta.localId, mesa };
    const limpia = req.nextUrl.clone();
    limpia.searchParams.delete("mesa");
    const res = NextResponse.redirect(limpia);
    res.cookies.set(COOKIE_SESION, codificarSesion(sesion), { httpOnly: true, sameSite: "lax", path: "/", maxAge: MAX_AGE });
    return res;
  }

  if (!sesion) {
    const login = new URL("/login", req.url);
    login.searchParams.set("next", pathname);
    return NextResponse.redirect(login);
  }

  if (!puede(sesion, ruta.seccion, ruta.localId)) {
    return NextResponse.redirect(new URL(inicioDe(sesion), req.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ["/locales/:path*"] };
