import { NextResponse } from "next/server";
import { COOKIE_SESION } from "@/lib/auth/sesion";

// Cierra la sesión. ?a=demo vuelve a la portada del panel demo.
export async function GET(req: Request) {
  const demo = new URL(req.url).searchParams.get("a") === "demo";
  const res = NextResponse.redirect(new URL(demo ? "/demo/panel" : "/ingresar?motivo=salir", req.url));
  res.cookies.delete(COOKIE_SESION);
  return res;
}
