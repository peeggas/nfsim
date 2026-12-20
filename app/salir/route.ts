import { cookies } from "next/headers";
import { COOKIE_SESION, opcionesCookie } from "@/lib/auth/sesion";

/** Cierra la sesión (o la demo en vivo) y vuelve a la demo o a la portada. */
/** Redirección relativa: conserva el dominio con que entró la persona. */
const ir = (destino: string, status: number) => new Response(null, { status, headers: { location: destino } });

export async function GET(req: Request) {
  const jar = await cookies();
  jar.set(COOKIE_SESION, "", { ...opcionesCookie(req.headers.get("host")), maxAge: 0 });
  const url = new URL(req.url);
  return ir(url.searchParams.get("a") === "demo" ? "/demo" : "/", 303);
}
