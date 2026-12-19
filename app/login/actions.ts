"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { repo } from "@/lib/data/repo";
import { COOKIE_SESION, MAX_AGE, codificarSesion } from "@/lib/auth/sesion";
import { inicioDe, puede, seccionDeRuta } from "@/lib/auth/permisos";
import type { Sesion } from "@/types";

// Login de prueba: elegir una persona del equipo o entrar como cliente de una mesa.
// Con Supabase Auth esto pasa a ser signInWithPassword / magic link.
export async function entrar(formData: FormData) {
  const usuarioId = String(formData.get("usuario") ?? "");
  const siguiente = String(formData.get("next") ?? "");
  let sesion: Sesion | null = null;

  if (usuarioId === "cliente") {
    const localId = String(formData.get("local") ?? "");
    const mesa = Number(formData.get("mesa"));
    const local = await repo.obtenerLocal(localId);
    if (!local || !Number.isInteger(mesa) || mesa < 1 || mesa > local.mesas) redirect("/login?error=mesa");
    sesion = { rol: "cliente", usuario_id: null, nombre: `Mesa ${mesa}`, local_id: local.id, mesa };
  } else {
    const u = await repo.obtenerUsuario(usuarioId);
    if (!u) redirect("/login?error=usuario");
    sesion = { rol: u.rol, usuario_id: u.id, nombre: u.nombre, local_id: u.local_id };
  }

  (await cookies()).set(COOKIE_SESION, codificarSesion(sesion), {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: MAX_AGE,
  });

  // Solo vuelve a `next` si es una ruta interna que este rol puede ver.
  const ruta = siguiente.startsWith("/locales") ? seccionDeRuta(siguiente) : null;
  redirect(ruta && puede(sesion, ruta.seccion, ruta.localId) ? siguiente : inicioDe(sesion));
}
