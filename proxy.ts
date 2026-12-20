// Control de acceso por rol para /locales/** y /admin/**.
// - Sin sesión: va a /ingresar.
// - Clave temporal: primero debe crear su contraseña.
// - Un QR con ?mesa=N abre la carta como cliente de esa mesa, sin cuenta.
// - Una ruta que el rol no puede ver: vuelve a la pantalla de inicio de su rol.
// La firma de la sesión se revisa aquí; que la cuenta siga activa se revisa en cada página.
import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_SESION, codificarSesion, leerSesion, opcionesCookie } from "@/lib/auth/sesion";
import { PERMISOS, inicioDe, puede, seccionDeRuta } from "@/lib/auth/permisos";

/** Páginas del local abiertas a todos (la carta de Café Meridiano y su sala con clave). */
const PUBLICAS = /^\/locales\/[^/]+\/(carta|sala)\/?$/;

export async function proxy(req: NextRequest) {
  const { pathname, searchParams } = req.nextUrl;
  if (PUBLICAS.test(pathname)) return NextResponse.next();
  let sesion = await leerSesion(req.cookies.get(COOKIE_SESION)?.value);

  const aIngresar = () => {
    const url = new URL("/ingresar", req.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  };

  if (pathname.startsWith("/ingresar/clave")) {
    return sesion && sesion.rol !== "cliente" && !sesion.demo ? NextResponse.next() : aIngresar();
  }

  if (pathname.startsWith("/admin")) {
    if (!sesion) return aIngresar();
    if (sesion.cambiarClave) return NextResponse.redirect(new URL("/ingresar/clave", req.url));
    return sesion.rol === "admin" ? NextResponse.next() : NextResponse.redirect(new URL(inicioDe(sesion), req.url));
  }

  const ruta = seccionDeRuta(pathname);
  if (!ruta) return NextResponse.next();

  // Entrada por QR: /locales/casa-oliva/menu?mesa=7
  const mesa = Number(searchParams.get("mesa"));
  if (
    ruta.localId &&
    PERMISOS.cliente.includes(ruta.seccion) &&
    Number.isInteger(mesa) && mesa >= 1 && mesa <= 999 &&
    (!sesion || sesion.rol === "cliente")
  ) {
    sesion = { rol: "cliente", usuario_id: null, nombre: `Mesa ${mesa}`, local_id: ruta.localId, locales: [], empresa_id: null, mesa };
    const limpia = req.nextUrl.clone();
    limpia.searchParams.delete("mesa");
    const res = NextResponse.redirect(limpia);
    try {
      res.cookies.set(COOKIE_SESION, await codificarSesion(sesion), opcionesCookie(req.headers.get("host")));
    } catch {
      return NextResponse.redirect(new URL("/ingresar", req.url)); // sitio sin clave de sesión configurada
    }
    return res;
  }

  if (!sesion) return aIngresar();
  if (sesion.cambiarClave) return NextResponse.redirect(new URL("/ingresar/clave", req.url));
  if (!puede(sesion, ruta.seccion, ruta.localId)) {
    return NextResponse.redirect(new URL(inicioDe(sesion), req.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ["/locales/:path*", "/admin/:path*", "/ingresar/clave"] };
