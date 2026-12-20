"use server";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { repo } from "@/lib/data/repo";
import { ErrorDatos } from "@/lib/data/store";
import { COOKIE_SESION, codificarSesion, opcionesCookie } from "@/lib/auth/sesion";
import { inicioDe, puede, seccionDeRuta } from "@/lib/auth/permisos";
import { getSesion } from "@/lib/auth/servidor";
import { validarRut } from "@/lib/rut";
import type { EstadoUsuario, Sesion } from "@/types";

export type EstadoForm = { error?: string; campos?: Record<string, string> };

function sesionDe(u: EstadoUsuario): Sesion {
  return {
    rol: u.rol, usuario_id: u.id, nombre: u.nombre, local_id: u.local_id, locales: u.locales,
    empresa_id: u.empresa_id, cambiarClave: u.debe_cambiar_clave || undefined, version: u.version_sesion,
  };
}

async function guardarSesion(s: Sesion) {
  const host = (await headers()).get("host");
  (await cookies()).set(COOKIE_SESION, await codificarSesion(s), opcionesCookie(host));
}

export async function ingresar(_: EstadoForm, fd: FormData): Promise<EstadoForm> {
  const rutTxt = String(fd.get("rut") ?? "").trim();
  const correo = String(fd.get("correo") ?? "").trim().toLowerCase();
  const clave = String(fd.get("clave") ?? "");
  const siguiente = String(fd.get("next") ?? "");
  const campos = { rut: rutTxt, correo };

  const rut = validarRut(rutTxt);
  if (!rut) return { error: "Revisa el RUT: el número o el dígito verificador no coinciden.", campos };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) return { error: "Escribe un correo válido.", campos };
  if (!clave) return { error: "Escribe tu contraseña.", campos };

  let estado: EstadoUsuario;
  try {
    const r = await repo.acceder(correo, rut, clave);
    if ("error" in r) {
      return {
        error: r.error === "bloqueado"
          ? "Hubo demasiados intentos con este correo. Espera 15 minutos o pide una clave nueva a NFSim."
          : "El RUT, el correo o la contraseña no coinciden.",
        campos,
      };
    }
    estado = r;
  } catch (e) {
    return { error: e instanceof ErrorDatos ? e.message : "No pudimos revisar tu cuenta. Intenta de nuevo en un momento.", campos };
  }

  const sesion = sesionDe(estado);
  await guardarSesion(sesion);
  if (sesion.cambiarClave) redirect("/ingresar/clave");
  const ruta = siguiente.startsWith("/locales") ? seccionDeRuta(siguiente) : null;
  const destino =
    ruta && puede(sesion, ruta.seccion, ruta.localId) ? siguiente
    : siguiente.startsWith("/admin") && sesion.rol === "admin" ? siguiente
    : inicioDe(sesion);
  redirect(destino);
}

export async function cambiarClave(_: EstadoForm, fd: FormData): Promise<EstadoForm> {
  const sesion = await getSesion();
  if (!sesion?.usuario_id || sesion.rol === "cliente" || sesion.demo) redirect("/ingresar");
  const actual = String(fd.get("actual") ?? "");
  const nueva = String(fd.get("nueva") ?? "");
  const repetir = String(fd.get("repetir") ?? "");
  if (nueva.length < 8) return { error: "La nueva contraseña debe tener al menos 8 caracteres." };
  if (nueva !== repetir) return { error: "Las contraseñas nuevas no coinciden." };

  let estado: EstadoUsuario;
  try {
    const r = await repo.cambiarClave(sesion.usuario_id, actual, nueva);
    if ("error" in r) {
      return { error: r.error === "igual" ? "La nueva contraseña tiene que ser distinta de la actual." : "La contraseña actual no es correcta." };
    }
    estado = r;
  } catch (e) {
    return { error: e instanceof ErrorDatos ? e.message : "No pudimos guardar la contraseña. Intenta de nuevo." };
  }
  const nuevaSesion = sesionDe(estado);
  await guardarSesion(nuevaSesion);
  redirect(inicioDe(nuevaSesion));
}
