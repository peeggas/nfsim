"use server";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { repo } from "@/lib/data/repo";
import { ErrorDatos } from "@/lib/data/store";
import { COOKIE_SESION, MAX_AGE_DEMO, codificarSesion, opcionesCookie } from "@/lib/auth/sesion";

export type EstadoDemo = { error?: string };

/** Crea un local de demo solo para esta visita y entra a su dashboard como dueño. */
export async function iniciarDemo(_: EstadoDemo, _fd: FormData): Promise<EstadoDemo> {
  let id: string;
  try {
    id = await repo.crearDemo();
  } catch (e) {
    return { error: e instanceof ErrorDatos ? e.message : "No pudimos abrir la demo. Intenta de nuevo en un momento." };
  }
  const valor = await codificarSesion(
    { rol: "dueno", usuario_id: null, nombre: "Visitante", local_id: null, locales: [id], empresa_id: null, demo: true },
    MAX_AGE_DEMO,
  );
  (await cookies()).set(COOKIE_SESION, valor, opcionesCookie((await headers()).get("host"), MAX_AGE_DEMO));
  redirect(`/locales/${id}`);
}
