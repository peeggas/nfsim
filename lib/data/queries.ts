// Consultas derivadas (dashboard y ranking). Con Supabase pueden pasar a vistas SQL;
// la vista platos_top de db/schema.sql es el equivalente de rankingPlatos.

import { repo } from "@/lib/data/repo";
import { fechaLocal } from "@/lib/format";
import type {
  EstadoPedido, ID, MesaResumen, PedidoDetalle, PlatoRanking, ResumenLocal,
} from "@/types";
import { ESTADOS_PEDIDO } from "@/types";

export const ACTIVOS: EstadoPedido[] = ["pendiente", "cocinando", "listo"];

const esHoy = (iso: string) => fechaLocal(iso) === fechaLocal(new Date().toISOString());

export async function rankingPlatos(localId: ID, pedidos?: PedidoDetalle[]): Promise<PlatoRanking[]> {
  const [platos, lista] = await Promise.all([repo.listarPlatos(localId), pedidos ?? repo.listarPedidos(localId)]);
  const acc = new Map<ID, { unidades: number; ingresos: number }>();
  for (const p of lista)
    for (const i of p.items) {
      const a = acc.get(i.plato_id) ?? { unidades: 0, ingresos: 0 };
      a.unidades += i.cantidad;
      a.ingresos += i.cantidad * i.plato.precio;
      acc.set(i.plato_id, a);
    }
  return platos
    .map((plato) => ({ plato, ...(acc.get(plato.id) ?? { unidades: 0, ingresos: 0 }) }))
    .filter((r) => r.unidades > 0)
    .sort((a, b) => b.unidades - a.unidades || b.ingresos - a.ingresos);
}

export async function resumenLocal(localId: ID): Promise<ResumenLocal | null> {
  const local = await repo.obtenerLocal(localId);
  if (!local) return null;
  const [pedidos, solicitudes, resenas] = await Promise.all([
    repo.listarPedidos(localId),
    repo.listarSolicitudes(localId),
    repo.listarResenas(localId),
  ]);
  const hoy = pedidos.filter((p) => esHoy(p.created_at));
  const ventasHoy = hoy.reduce((s, p) => s + p.total, 0);

  const pedidosPorEstado = Object.fromEntries(ESTADOS_PEDIDO.map((e) => [e, 0])) as Record<EstadoPedido, number>;
  for (const p of hoy) pedidosPorEstado[p.estado] += 1;

  const mesas: MesaResumen[] = Array.from({ length: local.mesas }, (_, k) => {
    const numero = k + 1;
    const activos = pedidos.filter((p) => p.mesa === numero && ACTIVOS.includes(p.estado));
    const sol = solicitudes.filter((s) => s.mesa === numero);
    const fechas = [...activos.map((p) => p.created_at), ...sol.map((s) => s.created_at)].sort();
    const atencion = sol.length > 0 || activos.some((p) => p.estado === "listo");
    return {
      numero,
      estado: atencion ? "atencion" : activos.length ? "ocupada" : "libre",
      pedidosActivos: activos.length,
      solicitudes: sol.map((s) => s.tipo),
      desde: fechas[0] ?? null,
    };
  });

  const totalResenas = resenas.length;
  return {
    local,
    ventasHoy,
    pedidosHoy: hoy.length,
    ticketPromedio: hoy.length ? Math.round(ventasHoy / hoy.length) : 0,
    pedidosPorEstado,
    mesas,
    topPlatos: (await rankingPlatos(localId, hoy)).slice(0, 5),
    ratingPromedio: totalResenas ? resenas.reduce((s, r) => s + r.rating, 0) / totalResenas : null,
    totalResenas,
    solicitudesAbiertas: solicitudes.length,
  };
}
