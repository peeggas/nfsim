import { NextResponse } from "next/server";
import { COOKIE_SESION } from "@/lib/auth/sesion";

export async function GET(req: Request) {
  const res = NextResponse.redirect(new URL("/login", req.url));
  res.cookies.delete(COOKIE_SESION);
  return res;
}
