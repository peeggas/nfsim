"use server";
// Acciones de administración: clientes (empresas), locales y cuentas.
// Cada acción revisa la sesión: el admin de NFSim puede todo; un dueño solo su equipo.
import { revalidatePath } from "next/cache";
import { repo } from "@/lib/data/repo";
import { ErrorDatos } from "@/lib/data/store";
import { getSesion } from "@/lib/auth/servidor";
import { accesoAlLocal } from "@/lib/auth/permisos";
import { validarRut, formatoRut } from "@/lib/rut";
import { claveTemporal, correoValido, slug } from "@/lib/cuentas";
import type { RolCuenta, Sesion, Usuario } from "@/types";

export type CuentaCreada = { nombre: string; correo: string; rut: string; clave: string; nueva: boolean };
export type EstadoAccion = { error?: string; ok?: string; cuenta?: CuentaCreada; n?: number };

const txt = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const mensajeError = (e: unknown) => (e instanceof ErrorDatos ? e.message : "No se pudo guardar. Intenta de nuevo.");

async function sesionAdmin(): Promise<Sesion | null> {
  const s = await getSesion();
  return s?.rol === "admin" && !s.cambiarClave ? s : null;
}

async function idLocalLibre(nombre: string): Promise<string> {
  const base = slug(nombre);
  for (let i = 1; i < 50; i++) {
    const id = i === 1 ? base : `${base}-${i}`;
    if (!(await repo.obtenerLocal(id))) return id;
  }
  return `${base}-${crypto.randomUUID().slice(0, 6)}`;
}

/** RUT con el que entra la cuenta: el de su empresa (o el personal, si es admin). */
async function rutDeIngreso(u: { rut?: string | null; empresa_id?: string | null; local_id?: string | null }) {
  let empresaId = u.empresa_id ?? null;
  if (!empresaId && u.local_id) empresaId = (await repo.obtenerLocal(u.local_id))?.empresa_id ?? null;
  const empresa = empresaId ? await repo.obtenerEmpresa(empresaId) : null;
  return formatoRut(empresa?.rut ?? u.rut ?? "");
}

/** ¿Esta sesión administra esta cuenta? Admin: todas. Dueño: cocina y mesero de sus locales. */
function administra(s: Sesion | null, u: Usuario): boolean {
  if (!s || s.cambiarClave || s.demo) return false;
  if (s.rol === "admin") return true;
  return s.rol === "dueno" && (u.rol === "cocina" || u.rol === "mesero") && !!u.local_id && accesoAlLocal(s, u.local_id);
}

export async function crearCliente(_: EstadoAccion, fd: FormData): Promise<EstadoAccion> {
  if (!(await sesionAdmin())) return { error: "Solo el administrador de NFSim crea clientes." };
  const empresaNombre = txt(fd, "empresa_nombre");
  const empresaRut = validarRut(txt(fd, "empresa_rut"));
  const localNombre = txt(fd, "local_nombre");
  const mesas = Number(txt(fd, "local_mesas"));
  const duenoNombre = txt(fd, "dueno_nombre");
  const correo = txt(fd, "dueno_correo").toLowerCase();
  const duenoRutTxt = txt(fd, "dueno_rut");
  const duenoRut = duenoRutTxt ? validarRut(duenoRutTxt) : null;

  if (!empresaNombre) return { error: "Falta el nombre de la empresa." };
  if (!empresaRut) return { error: "Revisa el RUT de la empresa: el dígito verificador no coincide." };
  if (!localNombre) return { error: "Falta el nombre del local." };
  if (!Number.isInteger(mesas) || mesas < 1 || mesas > 999) return { error: "Las mesas van de 1 a 999." };
  if (!duenoNombre) return { error: "Falta el nombre del dueño." };
  if (!correoValido(correo)) return { error: "Revisa el correo del dueño." };
  if (duenoRutTxt && !duenoRut) return { error: "Revisa el RUT del dueño: el dígito verificador no coincide." };

  const clave = claveTemporal();
  try {
    await repo.crearCliente(
      {
        empresa: { nombre: empresaNombre, rut: empresaRut },
        local: { id: await idLocalLibre(localNombre), nombre: localNombre, direccion: txt(fd, "local_direccion"), mesas },
        dueno: { nombre: duenoNombre, correo, rut: duenoRut },
      },
      clave,
    );
  } catch (e) {
    return { error: mensajeError(e) };
  }
  revalidatePath("/admin");
  revalidatePath("/locales");
  return { ok: `${empresaNombre} quedó creado.`, cuenta: { nombre: duenoNombre, correo, rut: formatoRut(empresaRut), clave, nueva: true }, n: Date.now() };
}

export async function crearLocal(_: EstadoAccion, fd: FormData): Promise<EstadoAccion> {
  if (!(await sesionAdmin())) return { error: "Solo el administrador de NFSim agrega locales." };
  const empresaId = txt(fd, "empresa_id");
  const nombre = txt(fd, "nombre");
  const mesas = Number(txt(fd, "mesas"));
  if (!nombre) return { error: "Falta el nombre del local." };
  if (!Number.isInteger(mesas) || mesas < 1 || mesas > 999) return { error: "Las mesas van de 1 a 999." };
  try {
    await repo.crearLocal(empresaId, { id: await idLocalLibre(nombre), nombre, direccion: txt(fd, "direccion"), mesas });
  } catch (e) {
    return { error: mensajeError(e) };
  }
  revalidatePath(`/admin/${empresaId}`);
  revalidatePath("/locales");
  return { ok: `${nombre} quedó agregado. Los dueños de esta empresa ya lo ven en su panel.`, n: Date.now() };
}

export async function crearCuenta(_: EstadoAccion, fd: FormData): Promise<EstadoAccion> {
  const s = await getSesion();
  const rol = txt(fd, "rol") as RolCuenta;
  const nombre = txt(fd, "nombre");
  const correo = txt(fd, "correo").toLowerCase();
  const rutTxt = txt(fd, "rut");
  const rut = rutTxt ? validarRut(rutTxt) : null;
  const empresaId = txt(fd, "empresa_id") || null;
  const localId = txt(fd, "local_id") || null;

  if (rol === "dueno") {
    if (s?.rol !== "admin" || s.cambiarClave || !empresaId) return { error: "Solo el administrador de NFSim crea cuentas de dueño." };
  } else if (rol === "cocina" || rol === "mesero") {
    if (!s || s.demo || s.cambiarClave || !localId || !(s.rol === "admin" || (s.rol === "dueno" && accesoAlLocal(s, localId))))
      return { error: "No puedes crear cuentas en este local." };
  } else {
    return { error: "Elige el tipo de cuenta." };
  }
  if (!nombre) return { error: "Falta el nombre." };
  if (!correoValido(correo)) return { error: "Revisa el correo." };
  if (rutTxt && !rut) return { error: "Revisa el RUT: el dígito verificador no coincide." };

  const clave = claveTemporal();
  try {
    await repo.crearUsuario(
      { nombre, correo, rut, rol, empresa_id: rol === "dueno" ? empresaId : null, local_id: rol === "dueno" ? null : localId },
      clave,
    );
  } catch (e) {
    return { error: mensajeError(e) };
  }
  revalidatePath(rol === "dueno" ? `/admin/${empresaId}` : `/locales/${localId}/equipo`);
  const rutIngreso = await rutDeIngreso({ empresa_id: rol === "dueno" ? empresaId : null, local_id: localId });
  return { cuenta: { nombre, correo, rut: rutIngreso, clave, nueva: true }, n: Date.now() };
}

export async function nuevaClave(_: EstadoAccion, fd: FormData): Promise<EstadoAccion> {
  const s = await getSesion();
  const u = await repo.obtenerUsuario(txt(fd, "usuario_id"));
  if (!u || !administra(s, u)) return { error: "No puedes cambiar esta cuenta." };
  if (u.id === s?.usuario_id) return { error: "Para tu propia cuenta usa Cambiar contraseña." };
  const clave = claveTemporal();
  try {
    await repo.fijarClave(u.id, clave, true);
  } catch (e) {
    return { error: mensajeError(e) };
  }
  return { cuenta: { nombre: u.nombre, correo: u.correo ?? "", rut: await rutDeIngreso(u), clave, nueva: false }, n: Date.now() };
}

export async function cambiarActivo(_: EstadoAccion, fd: FormData): Promise<EstadoAccion> {
  const s = await getSesion();
  const u = await repo.obtenerUsuario(txt(fd, "usuario_id"));
  if (!u || !administra(s, u)) return { error: "No puedes cambiar esta cuenta." };
  if (u.id === s?.usuario_id) return { error: "No puedes desactivar tu propia cuenta." };
  const activo = txt(fd, "activo") === "1";
  try {
    await repo.cambiarActivo(u.id, activo);
  } catch (e) {
    return { error: mensajeError(e) };
  }
  revalidatePath(u.local_id ? `/locales/${u.local_id}/equipo` : `/admin/${u.empresa_id}`);
  return { ok: activo ? `${u.nombre} puede volver a entrar.` : `${u.nombre} ya no puede entrar. Su sesión se cerró.`, n: Date.now() };
}
