import "server-only";
import { cookies } from "next/headers";
import { COOKIE_SESION, leerSesion } from "./sesion";
import type { Sesion } from "@/types";

export async function getSesion(): Promise<Sesion | null> {
  const jar = await cookies();
  return leerSesion(jar.get(COOKIE_SESION)?.value);
}

/** Admin o alguien limitado a este local. */
export function accesoAlLocal(sesion: Sesion | null, localId: string) {
  return !!sesion && (sesion.rol === "admin" || sesion.local_id === localId);
}
