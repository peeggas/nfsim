"use client";
import { useState } from "react";
import { usePolling, useReloj } from "@/hooks/usePolling";
import { api } from "@/lib/cliente-api";
import { codigoPedido, hora, minutosDesde, transcurrido } from "@/lib/format";
import type { EstadoPedido, PedidoDetalle } from "@/types";

const COLUMNAS: { estado: EstadoPedido; titulo: string; accion?: { a: EstadoPedido; texto: string }; tono: string }[] = [
  { estado: "pendiente", titulo: "Pendiente", accion: { a: "cocinando", texto: "Empezar" }, tono: "border-pend bg-pend-bg text-pend" },
  { estado: "cocinando", titulo: "Cocinando", accion: { a: "listo", texto: "Marcar listo" }, tono: "border-cook bg-cook-bg text-cook" },
  { estado: "listo", titulo: "Listo para retirar", tono: "border-ready bg-ready-bg text-ready" },
];

/** Minutos desde que entró el pedido a partir de los cuales se marca como atrasado. */
const ATRASO_MIN = 15;

export function KitchenBoard({ localId, inicial, ahoraServidor }: { localId: string; inicial: PedidoDetalle[]; ahoraServidor: number }) {
  const url = `/api/locales/${localId}/pedidos?estados=pendiente,cocinando,listo`;
  const { data: pedidos, setData, error, recargar } = usePolling<PedidoDetalle[]>(url, inicial, 4000);
  const ahora = useReloj(20_000, ahoraServidor);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [aviso, setAviso] = useState("");

  async function mover(p: PedidoDetalle, estado: EstadoPedido) {
    setOcupado(p.id);
    setAviso("");
    // Cambio optimista: la tarjeta se mueve al instante y se corrige si el servidor rechaza.
    const previo = pedidos;
    setData(pedidos.map((x) => (x.id === p.id ? { ...x, estado } : x)));
    try {
      await api(`/api/pedidos/${p.id}`, "PATCH", { estado });
    } catch (e) {
      setData(previo);
      setAviso((e as Error).message);
    } finally {
      setOcupado(null);
      void recargar();
    }
  }

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold sm:text-4xl">Cocina</h1>
          <p className="text-muted">Los pedidos llegan solos. Más antiguos arriba.</p>
        </div>
        <p className="text-sm text-muted" role="status">
          {error ? <span className="font-semibold text-alert">Sin conexión: reintentando…</span> : "En vivo · cada 4 s"}
        </p>
      </div>
      {aviso ? <p role="alert" className="mb-4 rounded-xl bg-alert-bg px-4 py-2 text-sm font-semibold text-alert">{aviso}</p> : null}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {COLUMNAS.map((col) => {
          const lista = pedidos
            .filter((p) => p.estado === col.estado)
            .sort((a, b) => a.created_at.localeCompare(b.created_at));
          return (
            <section key={col.estado} aria-labelledby={`col-${col.estado}`} className="flex min-w-0 flex-col rounded-2xl bg-surface p-3">
              <h2 id={`col-${col.estado}`} className="flex items-center justify-between px-1 pb-3 text-lg font-bold">
                {col.titulo}
                <span className={`num rounded-full border px-2.5 text-sm ${col.tono}`}>{lista.length}</span>
              </h2>
              <ul className="grid gap-3">
                {lista.length === 0 ? (
                  <li className="rounded-xl border border-dashed border-line px-3 py-6 text-center text-sm text-muted">Nada por ahora</li>
                ) : lista.map((p) => {
                  const min = minutosDesde(p.created_at, ahora);
                  const atrasado = p.estado !== "listo" && min >= ATRASO_MIN;
                  return (
                    <li key={p.id} className={`rounded-xl border-2 bg-card p-4 ${atrasado ? "border-alert" : "border-transparent"}`}>
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-display text-2xl font-bold">Mesa {p.mesa}</span>
                        <span className={`num text-sm font-semibold ${atrasado ? "text-alert" : "text-muted"}`}>
                          {transcurrido(p.created_at, ahora)}{atrasado ? " · atrasado" : ""}
                        </span>
                      </div>
                      <p className="num text-xs text-muted">{codigoPedido(p.id)} · {hora(p.created_at)}{p.mesero_id ? "" : " · desde el QR"}</p>
                      <ul className="mt-3 grid gap-1.5 border-t border-line pt-3">
                        {p.items.map((i) => (
                          <li key={i.id} className="text-base">
                            <b className="num mr-1.5">{i.cantidad}×</b>{i.plato.nombre}
                            {i.notas ? <span className="mt-0.5 block rounded-md bg-pend-bg px-2 py-0.5 text-sm font-semibold text-pend">{i.notas}</span> : null}
                          </li>
                        ))}
                      </ul>
                      <div className="mt-4 flex gap-2">
                        {col.accion ? (
                          <button
                            onClick={() => mover(p, col.accion!.a)}
                            disabled={ocupado === p.id}
                            className="btn btn-primary flex-1 !py-3 !text-base"
                          >
                            {col.accion.texto}
                          </button>
                        ) : (
                          <>
                            <span className="flex-1 self-center text-sm text-muted">Esperando al mesero</span>
                            <button onClick={() => mover(p, "cocinando")} disabled={ocupado === p.id} className="btn btn-ghost">Volver a cocinar</button>
                          </>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
