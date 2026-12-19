"use client";
import Link from "next/link";
import { usePolling } from "@/hooks/usePolling";
import { formatoCLP, hora } from "@/lib/format";
import { ESTADOS_PEDIDO, type PedidoDetalle } from "@/types";

const PASOS = ["Recibido", "En cocina", "Listo", "En tu mesa"];

export function PedidosMesa({ localId, mesa, inicial }: { localId: string; mesa: number; inicial: PedidoDetalle[] }) {
  const { data } = usePolling<PedidoDetalle[]>(`/api/locales/${localId}/pedidos`, inicial, 5000);
  const total = data.reduce((s, p) => s + p.total, 0);

  return (
    <div className="mx-auto max-w-2xl">
      <p className="label">Mesa {mesa}</p>
      <h1 className="mt-1 text-4xl font-bold">Tus pedidos</h1>
      <p className="mt-1 text-muted">El estado se actualiza solo.</p>

      {data.length === 0 ? (
        <div className="panel mt-6 text-center">
          <p className="font-semibold">Todavía no hay pedidos en esta mesa.</p>
          <Link href={`/locales/${localId}/menu`} className="btn btn-primary mt-4">Ver la carta</Link>
        </div>
      ) : (
        <ul className="mt-6 grid gap-4">
          {data.map((p) => {
            const paso = ESTADOS_PEDIDO.indexOf(p.estado);
            return (
              <li key={p.id} className="panel">
                <div className="flex items-baseline justify-between gap-2">
                  <b className="num">Pedido de las {hora(p.created_at)}</b>
                  <span className="num font-semibold">{formatoCLP(p.total)}</span>
                </div>
                <ol className="mt-4 grid grid-cols-4 gap-1" aria-label={`Estado: ${PASOS[paso]}`}>
                  {PASOS.map((t, i) => (
                    <li key={t} className="grid gap-1.5 text-center text-xs font-semibold">
                      <span className={`h-1.5 rounded-full ${i <= paso ? "bg-primary" : "bg-surface"}`} />
                      <span className={i === paso ? "text-primary" : "text-muted"}>{t}</span>
                    </li>
                  ))}
                </ol>
                <ul className="mt-4 grid gap-1 border-t border-line pt-3 text-sm">
                  {p.items.map((i) => (
                    <li key={i.id} className="flex justify-between gap-2">
                      <span><b className="num">{i.cantidad}×</b> {i.plato.nombre}</span>
                      <span className="num text-muted">{formatoCLP(i.cantidad * i.plato.precio)}</span>
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
          <li className="flex justify-between px-1 text-lg font-bold">
            <span>Total de la mesa</span><span className="num">{formatoCLP(total)}</span>
          </li>
        </ul>
      )}
      <div className="mt-6 flex flex-wrap gap-2">
        <Link href={`/locales/${localId}/menu`} className="btn btn-outline">Volver a la carta</Link>
        <Link href={`/locales/${localId}/menu/resenas`} className="btn btn-ghost">Dejar una reseña</Link>
      </div>
    </div>
  );
}
