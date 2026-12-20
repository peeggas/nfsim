import "server-only";
// Implementación de Repositorio sobre Supabase (tablas de db/schema.sql).
// Corre solo en el servidor con la clave secreta: RLS bloquea el acceso directo desde el navegador
// y los permisos por rol se aplican en las rutas de API.

import { createClient, type PostgrestError, type SupabaseClient } from "@supabase/supabase-js";
import { ErrorDatos, type Repositorio, type ResultadoAcceso, type ResultadoCambioClave } from "@/lib/data/store";
import type { Empresa, EstadoUsuario, Local, PedidoDetalle, Plato, Resena, SolicitudMesa, Usuario } from "@/types";

let cliente: SupabaseClient | null = null;
function sb(): SupabaseClient {
  cliente ??= createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return cliente;
}

/** Mensajes para los datos que no se pueden repetir (índices únicos). */
const DUPLICADO: [string, string][] = [
  ["empresas_rut_key", "Ya existe un cliente con ese RUT."],
  ["usuarios_correo_uq", "Ese correo ya tiene una cuenta."],
  ["locales_pkey", "Ya existe un local con esa dirección web."],
];

/** Los errores de las funciones de la base traen un código propio: P0400, P0409, P0002. */
function fallar(e: PostgrestError): never {
  if (e.code === "23505") {
    const m = DUPLICADO.find(([indice]) => `${e.message} ${e.details}`.includes(indice));
    throw new ErrorDatos(m ? m[1] : "Ese dato ya existe.", 409);
  }
  const status = e.code === "P0409" ? 409 : e.code === "P0002" ? 404 : e.code === "P0400" ? 400 : 500;
  if (status === 500) console.error("Supabase:", e);
  throw new ErrorDatos(status === 500 ? "Error de base de datos." : e.message, status);
}

function datos<T>(r: { data: T | null; error: PostgrestError | null }): T {
  if (r.error) fallar(r.error);
  return r.data as T;
}

const COLS_PEDIDO = "id, local_id, mesa, mesero_id, estado, created_at, updated_at, total, items";
const COLS_LOCAL = "id, nombre, direccion, estado, mesas, empresa_id, es_demo, demo_expira";
const COLS_USUARIO = "id, nombre, rol, local_id, correo, rut, empresa_id, activo, debe_cambiar_clave, ultimo_acceso";

export const supabaseRepo: Repositorio = {
  async listarLocales(filtro = {}) {
    let q = sb().from("locales").select(COLS_LOCAL).eq("es_demo", false).order("nombre");
    if (filtro.empresaId) q = q.eq("empresa_id", filtro.empresaId);
    return datos(await q) as Local[];
  },
  async obtenerLocal(id) {
    return datos(await sb().from("locales").select(COLS_LOCAL).eq("id", id).maybeSingle()) as Local | null;
  },
  async listarUsuarios(filtro = {}) {
    let q = sb().from("usuarios").select(COLS_USUARIO).order("created_at");
    if (filtro.localId) q = q.eq("local_id", filtro.localId);
    if (filtro.empresaId) q = q.eq("empresa_id", filtro.empresaId);
    return datos(await q) as Usuario[];
  },
  async obtenerUsuario(id) {
    return datos(await sb().from("usuarios").select(COLS_USUARIO).eq("id", id).maybeSingle()) as Usuario | null;
  },

  async listarEmpresas() {
    return datos(await sb().from("empresas").select("id, nombre, rut, created_at").order("nombre")) as Empresa[];
  },
  async obtenerEmpresa(id) {
    return datos(await sb().from("empresas").select("id, nombre, rut, created_at").eq("id", id).maybeSingle()) as Empresa | null;
  },
  async crearCliente(c, claveTemporal) {
    return datos(
      await sb().rpc("nfsim_crear_cliente", { p_empresa: c.empresa, p_local: c.local, p_dueno: c.dueno, p_clave: claveTemporal }),
    ) as { empresa_id: string; usuario: EstadoUsuario };
  },
  async crearLocal(empresaId, l) {
    return datos(
      await sb().from("locales").insert({ ...l, empresa_id: empresaId }).select(COLS_LOCAL).single(),
    ) as Local;
  },
  async crearUsuario(c, claveTemporal) {
    return datos(
      await sb().rpc("nfsim_crear_usuario", {
        p_nombre: c.nombre, p_correo: c.correo, p_rut: c.rut, p_rol: c.rol,
        p_empresa: c.empresa_id, p_local: c.local_id, p_clave: claveTemporal,
      }),
    ) as EstadoUsuario;
  },
  async acceder(correo, rut, clave) {
    return datos(await sb().rpc("nfsim_login", { p_correo: correo, p_rut: rut, p_clave: clave })) as ResultadoAcceso;
  },
  async estadoUsuario(id) {
    return datos(await sb().rpc("nfsim_estado_usuario", { p_id: id })) as EstadoUsuario | null;
  },
  async cambiarClave(id, actual, nueva) {
    return datos(await sb().rpc("nfsim_cambiar_clave", { p_usuario: id, p_actual: actual, p_nueva: nueva })) as ResultadoCambioClave;
  },
  async fijarClave(id, clave, temporal) {
    return datos(await sb().rpc("nfsim_fijar_clave", { p_usuario: id, p_clave: clave, p_temporal: temporal })) as EstadoUsuario;
  },
  async cambiarActivo(id, activo) {
    const u = datos(await sb().from("usuarios").select("version_sesion").eq("id", id).maybeSingle()) as { version_sesion: number } | null;
    if (!u) throw new ErrorDatos("La cuenta no existe.", 404);
    datos(await sb().from("usuarios").update({ activo, version_sesion: u.version_sesion + 1 }).eq("id", id));
  },

  async crearDemo() {
    return datos(await sb().rpc("nfsim_crear_demo")) as string;
  },
  async crearPlato(localId, p) {
    return datos(
      await sb().from("platos").insert({ local_id: localId, nombre: p.nombre, precio: p.precio, categoria: p.categoria, orden: 100 })
        .select("id, local_id, nombre, precio, categoria, disponible, descripcion").single(),
    ) as Plato;
  },

  async listarPlatos(localId) {
    return datos(
      await sb().from("platos").select("id, local_id, nombre, precio, categoria, disponible, descripcion").eq("local_id", localId).order("orden"),
    ) as Plato[];
  },
  async cambiarDisponible(localId, platoId, disponible) {
    return datos(
      await sb().from("platos").update({ disponible }).eq("id", platoId).eq("local_id", localId)
        .select("id, local_id, nombre, precio, categoria, disponible, descripcion").maybeSingle(),
    ) as Plato | null;
  },

  async listarPedidos(localId, filtro = {}) {
    let q = sb().from("pedidos_detalle").select(COLS_PEDIDO).eq("local_id", localId).order("created_at", { ascending: false });
    if (filtro.estados) q = q.in("estado", filtro.estados);
    if (filtro.mesa !== undefined) q = q.eq("mesa", filtro.mesa);
    return datos(await q.limit(500)) as PedidoDetalle[];
  },
  async obtenerPedido(id) {
    return datos(await sb().from("pedidos_detalle").select(COLS_PEDIDO).eq("id", id).maybeSingle()) as PedidoDetalle | null;
  },
  async crearPedido(localId, input, meseroId, idExterno) {
    const id = datos(
      await sb().rpc("crear_pedido", {
        p_local: localId,
        p_mesa: input.mesa,
        p_items: (input.items ?? []).filter((i) => i.cantidad > 0),
        p_mesero: meseroId,
        p_externo: idExterno ?? null,
      }),
    ) as string;
    return (await this.obtenerPedido(id))!;
  },
  async cambiarEstado(pedidoId, estado) {
    const r = datos(
      await sb().from("pedidos").update({ estado, updated_at: new Date().toISOString() }).eq("id", pedidoId).select("id").maybeSingle(),
    );
    return r ? this.obtenerPedido(pedidoId) : null;
  },

  async listarResenas(localId) {
    return datos(
      await sb().from("resenas").select("id, local_id, plato_id, rating, comentario, created_at").eq("local_id", localId).order("created_at", { ascending: false }),
    ) as Resena[];
  },
  async crearResena(localId, input) {
    if (![1, 2, 3, 4, 5].includes(input.rating)) throw new ErrorDatos("La valoración va de 1 a 5 estrellas.");
    if (input.plato_id) {
      const p = datos(await sb().from("platos").select("id").eq("id", input.plato_id).eq("local_id", localId).maybeSingle());
      if (!p) throw new ErrorDatos("El plato no existe en esta carta.");
    }
    return datos(
      await sb().from("resenas")
        .insert({ local_id: localId, plato_id: input.plato_id, rating: input.rating, comentario: input.comentario.trim().slice(0, 600) })
        .select("id, local_id, plato_id, rating, comentario, created_at").single(),
    ) as Resena;
  },

  async listarSolicitudes(localId, soloAbiertas = true) {
    let q = sb().from("solicitudes_mesa").select("id, local_id, mesa, tipo, atendida, created_at").eq("local_id", localId).order("created_at");
    if (soloAbiertas) q = q.eq("atendida", false);
    return datos(await q) as SolicitudMesa[];
  },
  async obtenerSolicitud(id) {
    return datos(await sb().from("solicitudes_mesa").select("id, local_id, mesa, tipo, atendida, created_at").eq("id", id).maybeSingle()) as SolicitudMesa | null;
  },
  async crearSolicitud(localId, mesa, tipo) {
    const cols = "id, local_id, mesa, tipo, atendida, created_at";
    const r = await sb().from("solicitudes_mesa").insert({ local_id: localId, mesa, tipo }).select(cols).single();
    // Ya había una abierta para esa mesa y tipo (índice único parcial): se devuelve esa.
    if (r.error?.code === "23505") {
      return datos(
        await sb().from("solicitudes_mesa").select(cols).eq("local_id", localId).eq("mesa", mesa).eq("tipo", tipo).eq("atendida", false).single(),
      ) as SolicitudMesa;
    }
    return datos(r) as SolicitudMesa;
  },
  async atenderSolicitud(id) {
    return datos(
      await sb().from("solicitudes_mesa").update({ atendida: true }).eq("id", id).select("id, local_id, mesa, tipo, atendida, created_at").maybeSingle(),
    ) as SolicitudMesa | null;
  },
};
