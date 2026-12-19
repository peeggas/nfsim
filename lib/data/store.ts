// Capa de datos. Todas las vistas y rutas de API pasan por `repo`.
// Hoy es un almacén en memoria con los datos de prueba; para Supabase se escribe
// otra implementación de `Repositorio` con las mismas funciones (todas son async).

import { crearDatosIniciales, type DatosMock } from "@/lib/mock/data";
import type {
  EstadoPedido, ID, Local, NuevoPedidoInput, Pedido, PedidoDetalle, Plato, Rating, Resena,
  SolicitudMesa, TipoSolicitud, Usuario,
} from "@/types";
import { ESTADOS_PEDIDO } from "@/types";

export interface Repositorio {
  listarLocales(): Promise<Local[]>;
  obtenerLocal(id: ID): Promise<Local | null>;
  listarUsuarios(localId?: ID): Promise<Usuario[]>;
  obtenerUsuario(id: ID): Promise<Usuario | null>;

  listarPlatos(localId: ID): Promise<Plato[]>;
  cambiarDisponible(localId: ID, platoId: ID, disponible: boolean): Promise<Plato | null>;

  listarPedidos(localId: ID, filtro?: { estados?: EstadoPedido[]; mesa?: number }): Promise<PedidoDetalle[]>;
  crearPedido(localId: ID, input: NuevoPedidoInput, meseroId: ID | null, idExterno?: string): Promise<PedidoDetalle>;
  obtenerPedido(id: ID): Promise<PedidoDetalle | null>;
  cambiarEstado(pedidoId: ID, estado: EstadoPedido): Promise<PedidoDetalle | null>;
  obtenerSolicitud(id: ID): Promise<SolicitudMesa | null>;

  listarResenas(localId: ID): Promise<Resena[]>;
  crearResena(localId: ID, input: { plato_id: ID | null; rating: Rating; comentario: string }): Promise<Resena>;

  listarSolicitudes(localId: ID, soloAbiertas?: boolean): Promise<SolicitudMesa[]>;
  crearSolicitud(localId: ID, mesa: number, tipo: TipoSolicitud): Promise<SolicitudMesa>;
  atenderSolicitud(id: ID): Promise<SolicitudMesa | null>;
}

export class ErrorDatos extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

// En desarrollo Next recarga módulos: el estado vive en globalThis para no perderse.
const g = globalThis as unknown as { __nfsimDatos?: DatosMock; __nfsimExternos?: Map<string, ID> };
function db(): DatosMock {
  g.__nfsimDatos ??= crearDatosIniciales();
  return g.__nfsimDatos;
}
/** Pedidos ya recibidos por id externo (reintentos del menú QR): no se duplican. */
function externos() {
  g.__nfsimExternos ??= new Map();
  return g.__nfsimExternos;
}

const ahora = () => new Date().toISOString();
const nuevoId = (prefijo: string) => `${prefijo}-${crypto.randomUUID()}`;

function detallar(pedido: Pedido, d: DatosMock): PedidoDetalle {
  const items = d.pedidoItems
    .filter((i) => i.pedido_id === pedido.id)
    .map((i) => {
      const p = d.platos.find((x) => x.id === i.plato_id);
      return {
        ...i,
        plato: p
          ? { id: p.id, nombre: p.nombre, precio: p.precio, categoria: p.categoria }
          : { id: i.plato_id, nombre: "Plato eliminado", precio: 0, categoria: "" },
      };
    });
  return { ...pedido, items, total: items.reduce((s, i) => s + i.cantidad * i.plato.precio, 0) };
}

export const memoria: Repositorio = {
  async listarLocales() {
    return db().locales;
  },
  async obtenerLocal(id) {
    return db().locales.find((l) => l.id === id) ?? null;
  },
  async listarUsuarios(localId) {
    return db().usuarios.filter((u) => !localId || u.local_id === localId);
  },
  async obtenerUsuario(id) {
    return db().usuarios.find((u) => u.id === id) ?? null;
  },

  async listarPlatos(localId) {
    return db().platos.filter((p) => p.local_id === localId);
  },
  async cambiarDisponible(localId, platoId, disponible) {
    const p = db().platos.find((x) => x.id === platoId && x.local_id === localId);
    if (!p) return null;
    p.disponible = disponible;
    return p;
  },

  async listarPedidos(localId, filtro = {}) {
    const d = db();
    return d.pedidos
      .filter((p) => p.local_id === localId)
      .filter((p) => !filtro.estados || filtro.estados.includes(p.estado))
      .filter((p) => filtro.mesa === undefined || p.mesa === filtro.mesa)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((p) => detallar(p, d));
  },

  async crearPedido(localId, input, meseroId, idExterno) {
    const d = db();
    const local = d.locales.find((l) => l.id === localId);
    if (!local) throw new ErrorDatos("El local no existe.", 404);
    if (local.estado !== "abierto") throw new ErrorDatos("El local no está recibiendo pedidos.", 409);
    if (!Number.isInteger(input.mesa) || input.mesa < 1 || input.mesa > local.mesas)
      throw new ErrorDatos(`La mesa debe estar entre 1 y ${local.mesas}.`);
    const lineas = (input.items ?? []).filter((i) => i.cantidad > 0);
    if (!lineas.length) throw new ErrorDatos("El pedido no tiene platos.");
    if (lineas.length > 40) throw new ErrorDatos("El pedido tiene demasiados platos.");

    if (idExterno) {
      const previo = externos().get(idExterno);
      const p = previo && d.pedidos.find((x) => x.id === previo);
      if (p) return detallar(p, d);
    }

    for (const l of lineas) {
      const plato = d.platos.find((p) => p.id === l.plato_id && p.local_id === localId);
      if (!plato) throw new ErrorDatos("Uno de los platos no existe en esta carta.");
      if (!plato.disponible) throw new ErrorDatos(`${plato.nombre} está agotado.`, 409);
      if (!Number.isInteger(l.cantidad) || l.cantidad > 50) throw new ErrorDatos("Cantidad no válida.");
    }

    const pedido: Pedido = {
      id: nuevoId("ped"),
      local_id: localId,
      mesa: input.mesa,
      mesero_id: meseroId,
      estado: "pendiente",
      created_at: ahora(),
      updated_at: ahora(),
    };
    d.pedidos.push(pedido);
    for (const l of lineas) {
      d.pedidoItems.push({
        id: nuevoId("it"),
        pedido_id: pedido.id,
        plato_id: l.plato_id,
        cantidad: l.cantidad,
        notas: l.notas?.trim().slice(0, 140) || null,
      });
    }
    if (idExterno) externos().set(idExterno, pedido.id);
    return detallar(pedido, d);
  },

  async obtenerPedido(id) {
    const d = db();
    const p = d.pedidos.find((x) => x.id === id);
    return p ? detallar(p, d) : null;
  },

  async obtenerSolicitud(id) {
    return db().solicitudes.find((x) => x.id === id) ?? null;
  },

  async cambiarEstado(pedidoId, estado) {
    if (!ESTADOS_PEDIDO.includes(estado)) throw new ErrorDatos("Estado no válido.");
    const d = db();
    const p = d.pedidos.find((x) => x.id === pedidoId);
    if (!p) return null;
    p.estado = estado;
    p.updated_at = ahora();
    return detallar(p, d);
  },

  async listarResenas(localId) {
    return db()
      .resenas.filter((r) => r.local_id === localId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  },
  async crearResena(localId, input) {
    const d = db();
    if (!d.locales.some((l) => l.id === localId)) throw new ErrorDatos("El local no existe.", 404);
    if (![1, 2, 3, 4, 5].includes(input.rating)) throw new ErrorDatos("La valoración va de 1 a 5 estrellas.");
    if (input.plato_id && !d.platos.some((p) => p.id === input.plato_id && p.local_id === localId))
      throw new ErrorDatos("El plato no existe en esta carta.");
    const r: Resena = {
      id: nuevoId("res"),
      local_id: localId,
      plato_id: input.plato_id,
      rating: input.rating,
      comentario: input.comentario.trim().slice(0, 600),
      created_at: ahora(),
    };
    d.resenas.push(r);
    return r;
  },

  async listarSolicitudes(localId, soloAbiertas = true) {
    return db()
      .solicitudes.filter((s) => s.local_id === localId && (!soloAbiertas || !s.atendida))
      .sort((a, b) => a.created_at.localeCompare(b.created_at));
  },
  async crearSolicitud(localId, mesa, tipo) {
    const d = db();
    // Una solicitud abierta por mesa y tipo: tocar dos veces el botón no duplica el aviso.
    const abierta = d.solicitudes.find((s) => s.local_id === localId && s.mesa === mesa && s.tipo === tipo && !s.atendida);
    if (abierta) return abierta;
    const s: SolicitudMesa = { id: nuevoId("sol"), local_id: localId, mesa, tipo, atendida: false, created_at: ahora() };
    d.solicitudes.push(s);
    return s;
  },
  async atenderSolicitud(id) {
    const s = db().solicitudes.find((x) => x.id === id);
    if (!s) return null;
    s.atendida = true;
    return s;
  },
};

