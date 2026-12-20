// Capa de datos. Todas las vistas y rutas de API pasan por `repo`.
// Hoy es un almacén en memoria con los datos de prueba; para Supabase se escribe
// otra implementación de `Repositorio` con las mismas funciones (todas son async).

import { crearDatosIniciales, type DatosMock } from "@/lib/mock/data";
import { hashClave, verificarClave } from "@/lib/data/clave-memoria";
import type {
  Empresa, EstadoPedido, EstadoUsuario, ID, Local, NuevoPedidoInput, Pedido, PedidoDetalle, Plato, Rating, Resena,
  RolCuenta, SolicitudMesa, TipoSolicitud, Usuario,
} from "@/types";
import { ESTADOS_PEDIDO } from "@/types";

export type ResultadoAcceso = EstadoUsuario | { error: "credenciales" | "bloqueado" };
export type ResultadoCambioClave = EstadoUsuario | { error: "actual" | "igual" };

export interface NuevaCuenta {
  nombre: string;
  correo: string;
  /** Normalizado (76354771K) o null. */
  rut: string | null;
  rol: RolCuenta;
  empresa_id: ID | null;
  local_id: ID | null;
}

export interface NuevoLocal { id: ID; nombre: string; direccion: string; mesas: number }

export interface NuevoCliente {
  empresa: { nombre: string; rut: string };
  local: NuevoLocal;
  dueno: { nombre: string; correo: string; rut: string | null };
}

export interface Repositorio {
  /** Locales de clientes (nunca los de la demo). */
  listarLocales(filtro?: { empresaId?: ID }): Promise<Local[]>;
  obtenerLocal(id: ID): Promise<Local | null>;
  listarUsuarios(filtro?: { localId?: ID; empresaId?: ID }): Promise<Usuario[]>;
  obtenerUsuario(id: ID): Promise<Usuario | null>;

  // Clientes de NFSim y cuentas
  listarEmpresas(): Promise<Empresa[]>;
  obtenerEmpresa(id: ID): Promise<Empresa | null>;
  crearCliente(c: NuevoCliente, claveTemporal: string): Promise<{ empresa_id: ID; usuario: EstadoUsuario }>;
  crearLocal(empresaId: ID, l: NuevoLocal): Promise<Local>;
  crearUsuario(c: NuevaCuenta, claveTemporal: string): Promise<EstadoUsuario>;
  acceder(correo: string, rut: string, clave: string): Promise<ResultadoAcceso>;
  estadoUsuario(id: ID): Promise<EstadoUsuario | null>;
  cambiarClave(id: ID, actual: string, nueva: string): Promise<ResultadoCambioClave>;
  fijarClave(id: ID, clave: string, temporal: boolean): Promise<EstadoUsuario>;
  /** Activa o desactiva una cuenta; desactivar cierra sus sesiones. */
  cambiarActivo(id: ID, activo: boolean): Promise<void>;

  // Demo en vivo
  crearDemo(): Promise<ID>;
  crearPlato(localId: ID, p: { nombre: string; precio: number; categoria: string }): Promise<Plato>;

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

function estadoDe(u: Usuario, d: DatosMock): EstadoUsuario {
  const empresa_id = u.empresa_id ?? d.locales.find((l) => l.id === u.local_id)?.empresa_id ?? null;
  const locales =
    u.rol === "dueno"
      ? d.locales.filter((l) => l.empresa_id === u.empresa_id && !l.es_demo).sort((a, b) => a.nombre.localeCompare(b.nombre)).map((l) => l.id)
      : u.local_id ? [u.local_id] : [];
  return {
    id: u.id, nombre: u.nombre, rol: u.rol, correo: u.correo ?? null, rut: u.rut ?? null,
    empresa_id, local_id: u.local_id, activo: u.activo !== false,
    debe_cambiar_clave: !!u.debe_cambiar_clave, version_sesion: d.versiones[u.id] ?? 1, locales,
  };
}

function correoLibre(d: DatosMock, correo: string) {
  if (d.usuarios.some((u) => u.correo?.toLowerCase() === correo.toLowerCase()))
    throw new ErrorDatos("Ese correo ya tiene una cuenta.", 409);
}

function borrarDemosVencidas(d: DatosMock) {
  const vencidos = new Set(d.locales.filter((l) => l.es_demo && l.demo_expira && l.demo_expira < ahora()).map((l) => l.id));
  if (!vencidos.size) return;
  d.locales = d.locales.filter((l) => !vencidos.has(l.id));
  d.platos = d.platos.filter((p) => !vencidos.has(p.local_id));
  const pedidos = new Set(d.pedidos.filter((p) => vencidos.has(p.local_id)).map((p) => p.id));
  d.pedidos = d.pedidos.filter((p) => !pedidos.has(p.id));
  d.pedidoItems = d.pedidoItems.filter((i) => !pedidos.has(i.pedido_id));
  d.resenas = d.resenas.filter((r) => !vencidos.has(r.local_id));
  d.solicitudes = d.solicitudes.filter((s) => !vencidos.has(s.local_id));
}

export const memoria: Repositorio = {
  async listarLocales(filtro = {}) {
    return db().locales.filter((l) => !l.es_demo && (!filtro.empresaId || l.empresa_id === filtro.empresaId));
  },
  async obtenerLocal(id) {
    return db().locales.find((l) => l.id === id) ?? null;
  },
  async listarUsuarios(filtro = {}) {
    return db().usuarios.filter(
      (u) => (!filtro.localId || u.local_id === filtro.localId) && (!filtro.empresaId || u.empresa_id === filtro.empresaId),
    );
  },
  async obtenerUsuario(id) {
    return db().usuarios.find((u) => u.id === id) ?? null;
  },

  async listarEmpresas() {
    return [...db().empresas].sort((a, b) => a.nombre.localeCompare(b.nombre));
  },
  async obtenerEmpresa(id) {
    return db().empresas.find((e) => e.id === id) ?? null;
  },
  async crearCliente(c, claveTemporal) {
    const d = db();
    if (d.empresas.some((e) => e.rut === c.empresa.rut)) throw new ErrorDatos("Ya existe un cliente con ese RUT.", 409);
    if (d.locales.some((l) => l.id === c.local.id)) throw new ErrorDatos("Ya existe un local con esa dirección web.", 409);
    correoLibre(d, c.dueno.correo);
    const empresa: Empresa = { id: nuevoId("emp"), nombre: c.empresa.nombre.trim(), rut: c.empresa.rut, created_at: ahora() };
    d.empresas.push(empresa);
    d.locales.push({ ...c.local, estado: "abierto", empresa_id: empresa.id });
    const usuario = await this.crearUsuario(
      { nombre: c.dueno.nombre, correo: c.dueno.correo, rut: c.dueno.rut, rol: "dueno", empresa_id: empresa.id, local_id: null },
      claveTemporal,
    );
    return { empresa_id: empresa.id, usuario };
  },
  async crearLocal(empresaId, l) {
    const d = db();
    if (!d.empresas.some((e) => e.id === empresaId)) throw new ErrorDatos("El cliente no existe.", 404);
    if (d.locales.some((x) => x.id === l.id)) throw new ErrorDatos("Ya existe un local con esa dirección web.", 409);
    const local: Local = { ...l, estado: "abierto", empresa_id: empresaId };
    d.locales.push(local);
    return local;
  },
  async crearUsuario(c, claveTemporal) {
    const d = db();
    correoLibre(d, c.correo);
    if (claveTemporal.length < 8) throw new ErrorDatos("La contraseña debe tener al menos 8 caracteres.");
    const u: Usuario = {
      id: nuevoId("u"), nombre: c.nombre.trim(), rol: c.rol, local_id: c.local_id, correo: c.correo.trim().toLowerCase(),
      rut: c.rut, empresa_id: c.empresa_id, activo: true, debe_cambiar_clave: true, ultimo_acceso: null,
    };
    d.usuarios.push(u);
    d.claves[u.id] = await hashClave(claveTemporal);
    d.versiones[u.id] = 2;
    return estadoDe(u, d);
  },
  async acceder(correo, rut, clave) {
    // Las cuentas de prueba (clave "prueba1234") solo funcionan fuera de producción o con
    // NFSIM_MODO_PRUEBA=1. Si el sitio publicado no tiene Supabase, nadie puede entrar.
    if (process.env.NODE_ENV === "production" && process.env.NFSIM_MODO_PRUEBA !== "1") return { error: "credenciales" };
    const d = db();
    const c = correo.trim().toLowerCase();
    const desde = Math.max(Date.now() - 15 * 60_000, ...d.intentos.filter((i) => i.correo === c && i.exito).map((i) => i.t));
    if (d.intentos.filter((i) => i.correo === c && !i.exito && i.t > desde).length >= 8) return { error: "bloqueado" };
    const u = d.usuarios.find((x) => x.correo?.toLowerCase() === c);
    let ok = !!u && !!d.claves[u.id] && (await verificarClave(clave, d.claves[u.id]));
    if (ok && u) {
      const est = estadoDe(u, d);
      const rutEmpresa = d.empresas.find((e) => e.id === est.empresa_id)?.rut;
      ok = !!rut && (rut === u.rut || rut === rutEmpresa) && u.activo !== false;
    }
    d.intentos.push({ correo: c, exito: ok, t: Date.now() });
    if (!ok || !u) return { error: "credenciales" };
    u.ultimo_acceso = ahora();
    return estadoDe(u, d);
  },
  async estadoUsuario(id) {
    const d = db();
    const u = d.usuarios.find((x) => x.id === id);
    return u ? estadoDe(u, d) : null;
  },
  async cambiarClave(id, actual, nueva) {
    const d = db();
    const u = d.usuarios.find((x) => x.id === id);
    if (!u || !d.claves[id] || !(await verificarClave(actual, d.claves[id]))) return { error: "actual" };
    if (actual === nueva) return { error: "igual" };
    return this.fijarClave(id, nueva, false);
  },
  async fijarClave(id, clave, temporal) {
    const d = db();
    const u = d.usuarios.find((x) => x.id === id);
    if (!u) throw new ErrorDatos("La cuenta no existe.", 404);
    if (clave.length < 8) throw new ErrorDatos("La contraseña debe tener al menos 8 caracteres.");
    d.claves[id] = await hashClave(clave);
    d.versiones[id] = (d.versiones[id] ?? 1) + 1;
    u.debe_cambiar_clave = temporal;
    return estadoDe(u, d);
  },
  async cambiarActivo(id, activo) {
    const d = db();
    const u = d.usuarios.find((x) => x.id === id);
    if (!u) throw new ErrorDatos("La cuenta no existe.", 404);
    u.activo = activo;
    d.versiones[id] = (d.versiones[id] ?? 1) + 1;
  },

  async crearDemo() {
    const d = db();
    borrarDemosVencidas(d);
    if (d.locales.filter((l) => l.es_demo && l.demo_expira).length >= 300)
      throw new ErrorDatos("La demo tiene muchas visitas en este momento. Intenta en unos minutos.", 409);
    const base = d.locales.find((l) => l.id === "demo-plantilla");
    if (!base) throw new ErrorDatos("Falta el local demo-plantilla.", 404);
    const id = `demo-${crypto.randomUUID().replace(/-/g, "").slice(0, 8)}`;
    d.locales.push({ ...base, id, estado: "abierto", es_demo: true, demo_expira: new Date(Date.now() + 24 * 3600_000).toISOString() });
    const platos = d.platos.filter((p) => p.local_id === base.id).map((p) => ({ ...p, id: nuevoId("pl"), local_id: id }));
    d.platos.push(...platos);
    // Historial de ejemplo: el dashboard no parte vacío.
    for (let i = 1; i <= 9; i++) {
      const creado = new Date(Date.now() - (i * 22 + Math.floor(Math.random() * 9)) * 60_000).toISOString();
      const pedido: Pedido = {
        id: nuevoId("ped"), local_id: id, mesa: 1 + Math.floor(Math.random() * base.mesas), mesero_id: null,
        estado: "entregado", created_at: creado, updated_at: creado,
      };
      d.pedidos.push(pedido);
      const elegidos = [...platos].sort(() => Math.random() - 0.5).slice(0, 1 + Math.floor(Math.random() * 3));
      for (const p of elegidos)
        d.pedidoItems.push({ id: nuevoId("it"), pedido_id: pedido.id, plato_id: p.id, cantidad: 1 + Math.floor(Math.random() * 2), notas: null });
    }
    const res: [Rating, string, number][] = [[5, "Pedir desde la mesa fue rapidísimo.", 50], [4, "Muy rico todo, el churrasco excelente.", 120], [5, "", 180]];
    for (const [rating, comentario, min] of res)
      d.resenas.push({ id: nuevoId("res"), local_id: id, plato_id: null, rating, comentario, created_at: new Date(Date.now() - min * 60_000).toISOString() });
    return id;
  },
  async crearPlato(localId, p) {
    const d = db();
    if (!d.locales.some((l) => l.id === localId)) throw new ErrorDatos("El local no existe.", 404);
    const plato: Plato = { id: nuevoId("pl"), local_id: localId, nombre: p.nombre, precio: p.precio, categoria: p.categoria, disponible: true };
    d.platos.push(plato);
    return plato;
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

