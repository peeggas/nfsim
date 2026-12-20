import { NextResponse } from "next/server";

// Dirección antigua: el inicio de sesión ahora está en /ingresar.
export function GET(req: Request) {
  const url = new URL(req.url);
  return NextResponse.redirect(new URL(`/ingresar${url.search}`, req.url), 308);
}
