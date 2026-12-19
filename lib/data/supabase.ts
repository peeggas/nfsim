import "server-only";
// Implementación de Repositorio sobre Supabase (tablas de db/schema.sql).
// Corre solo en el servidor con la clave secreta: RLS bloquea el acceso directo desde el navegador
// y los permisos por rol se aplican en las rutas de API.

import { createClient, type PostgrestError, type SupabaseClient } from "@supabase/supabase-js";
import { ErrorDatos, type Repositorio } from "@/lib/data/store";
import type { Local, PedidoDetalle, Plato, Resena, SolicitudMesa, Usuario } from "@/types";

let cliente: SupabaseClient | null = null;
function sb(): SupabaseClient {
  cliente ??= createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return cliente;
}

/** Los errores de crear_pedido traen un código propio: P0400, P0409, P0002. */
function fallar(e: PostgrestError): never {
  const status = e.code === "P0409" ? 409 : e.code === "P0002" ? 404 : e.code === "P0400" ? 400 : 500;
  if (status === 500) console.error("Supabase:", e);
  throw new ErrorDatos(status === 500 ? "Error de base de datos." : e.message, status);
}

function datos<T>(r: { data: T | null; error: PostgrestError | null }): T {
  if (r.error) fallar(r.error);
  return r.data as T;
}

const COLS_PEDIDO = "id, local_id, mesa, mesero_id, estado, created_at, updated_at, total, items";

export const supabaseRepo: Repositorio = {
  async listarLocales() {
    return datos(await sb().from("locales").select("id, nombre, direccion, estado, mesas").order("nombre")) as Local[];
  },
  async obtenerLocal(id) {
    return datos(await sb().from("locales").select("id, nombre, direccion, estado, mesas").eq("id", id).maybeSingle()) as Local | null;
  },
  async listarUsuarios(localId) {
    let q = sb().from("usuarios").select("id, nombre, rol, local_id").order("created_at");
    if (localId) q = q.eq("local_id", localId);
    return datos(await q) as Usuario[];
  },
  async obtenerUsuario(id) {
    return datos(await sb().from("usuarios").select("id, nombre, rol, local_id").eq("id", id).maybeSingle()) as Usuario | null;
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
