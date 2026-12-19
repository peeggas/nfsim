import Link from "next/link";
import { notFound } from "next/navigation";
import { repo } from "@/lib/data/repo";
import { getSesion } from "@/lib/auth/servidor";
import { AutoRefresh } from "@/components/AutoRefresh";
import { Encabezado, EstadoBadge, Vacio } from "@/components/ui";
import { ETIQUETA_ESTADO, codigoPedido, formatoCLP, hora } from "@/lib/format";
import { ESTADOS_PEDIDO, type EstadoPedido } from "@/types";
import { PedidosMesa } from "./PedidosMesa";

export const metadata = { title: "Pedidos" };
export const dynamic = "force-dynamic";

// Pedidos: el cliente sigue los de su mesa; el admin ve el historial del local.
export default async function PedidosPage({
  params, searchParams,
}: { params: Promise<{ localId: string }>; searchParams: Promise<{ estado?: string }> }) {
  const { localId } = await params;
  const { estado } = await searchParams;
  const sesion = await getSesion();
  const local = await repo.obtenerLocal(localId);
  if (!local || !sesion) notFound();

  if (sesion.rol === "cliente") {
    const propios = await repo.listarPedidos(localId, { mesa: sesion.mesa });
    return <PedidosMesa localId={localId} mesa={sesion.mesa!} inicial={propios} />;
  }

  const filtro = (ESTADOS_PEDIDO as readonly string[]).includes(estado ?? "") ? (estado as EstadoPedido) : undefined;
  const pedidos = await repo.listarPedidos(localId, filtro ? { estados: [filtro] } : {});
  const base = `/locales/${localId}/menu/pedidos`;

  return (
    <>
      <AutoRefresh ms={10_000} />
      <Encabezado titulo="Pedidos" texto="Historial y seguimiento de todas las órdenes del local." />
      <nav aria-label="Filtrar por estado" className="mb-4 flex flex-wrap gap-2">
        {[undefined, ...ESTADOS_PEDIDO].map((e) => (
          <Link
            key={e ?? "todos"}
            href={e ? `${base}?estado=${e}` : base}
            aria-current={filtro === e ? "page" : undefined}
            className={`btn border ${filtro === e ? "border-ink bg-ink text-white" : "border-line bg-card"}`}
          >
            {e ? ETIQUETA_ESTADO[e] : "Todos"}
          </Link>
        ))}
      </nav>
      <section className="panel overflow-x-auto">
        {pedidos.length ? (
          <table className="w-full min-w-[40rem] text-sm">
            <thead className="text-left text-xs text-muted">
              <tr>
                <th className="py-2 font-semibold">Pedido</th><th className="font-semibold">Hora</th><th className="font-semibold">Mesa</th>
                <th className="font-semibold">Platos</th><th className="font-semibold">Origen</th><th className="font-semibold">Estado</th><th className="text-right font-semibold">Total</th>
              </tr>
            </thead>
            <tbody>
              {pedidos.map((p) => (
                <tr key={p.id} className="border-t border-line align-top">
                  <td className="num py-2.5 font-semibold">{codigoPedido(p.id)}</td>
                  <td className="num py-2.5 text-muted">{hora(p.created_at)}</td>
                  <td className="num py-2.5 font-bold">{p.mesa}</td>
                  <td className="py-2.5 pr-3">{p.items.map((i) => `${i.cantidad}× ${i.plato.nombre}`).join(", ")}</td>
                  <td className="py-2.5 text-muted">{p.mesero_id ? "Mesero" : "QR"}</td>
                  <td className="py-2.5"><EstadoBadge estado={p.estado} /></td>
                  <td className="num py-2.5 text-right font-semibold">{formatoCLP(p.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <Vacio titulo="Sin pedidos con este filtro" />}
      </section>
    </>
  );
}
