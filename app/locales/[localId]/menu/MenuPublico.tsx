"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { api } from "@/lib/cliente-api";
import { formatoCLP } from "@/lib/format";
import type { Local, PedidoDetalle, Plato, TipoSolicitud } from "@/types";

/**
 * Carta pública. "pedido": el cliente en su mesa arma y envía el pedido.
 * "consulta": el mesero (o el admin en vista previa) solo la lee.
 */
export function MenuPublico({
  local, platos, modo, mesa,
}: { local: Local; platos: Plato[]; modo: "pedido" | "consulta"; mesa: number | null }) {
  const categorias = useMemo(() => [...new Set(platos.map((p) => p.categoria))], [platos]);
  const [filtro, setFiltro] = useState<string | null>(null);
  const [carrito, setCarrito] = useState<Record<string, number>>({});
  const [estado, setEstado] = useState<{ tipo: "ok" | "error"; texto: string } | null>(null);
  const [enviando, setEnviando] = useState(false);
  const puedePedir = modo === "pedido" && !!mesa;

  const lineas = Object.entries(carrito).filter(([, n]) => n > 0);
  const unidades = lineas.reduce((s, [, n]) => s + n, 0);
  const total = lineas.reduce((s, [id, n]) => s + n * (platos.find((p) => p.id === id)?.precio ?? 0), 0);

  const sumar = (id: string, d: number) => {
    setEstado(null);
    setCarrito((c) => ({ ...c, [id]: Math.max(0, Math.min(20, (c[id] ?? 0) + d)) }));
  };

  async function enviar() {
    setEnviando(true);
    try {
      await api<PedidoDetalle>(`/api/locales/${local.id}/pedidos`, "POST", {
        mesa,
        items: lineas.map(([plato_id, cantidad]) => ({ plato_id, cantidad })),
      });
      setCarrito({});
      setEstado({ tipo: "ok", texto: "Pedido enviado. La cocina ya lo tiene." });
    } catch (e) {
      setEstado({ tipo: "error", texto: (e as Error).message });
    } finally {
      setEnviando(false);
    }
  }

  async function avisar(tipo: TipoSolicitud) {
    try {
      await api(`/api/locales/${local.id}/solicitudes`, "POST", { tipo });
      setEstado({ tipo: "ok", texto: tipo === "cuenta" ? "Pediste la cuenta. Un mesero viene en camino." : "Avisamos al mesero." });
    } catch (e) {
      setEstado({ tipo: "error", texto: (e as Error).message });
    }
  }

  return (
    <div className="mx-auto max-w-3xl pb-28">
      <header className="mb-6">
        <p className="label">{local.nombre}{mesa ? ` · Mesa ${mesa}` : ""}</p>
        <h1 className="mt-1 text-4xl font-bold sm:text-5xl">Nuestra carta</h1>
        {puedePedir ? (
          <div className="mt-4 flex flex-wrap gap-2">
            <button onClick={() => avisar("mesero")} className="btn btn-outline">Llamar al mesero</button>
            <button onClick={() => avisar("cuenta")} className="btn btn-outline">Pedir la cuenta</button>
            <Link href={`/locales/${local.id}/menu/pedidos`} className="btn btn-ghost">Mis pedidos</Link>
          </div>
        ) : null}
        {local.estado !== "abierto" && modo === "pedido" ? (
          <p className="mt-4 rounded-xl bg-pend-bg px-4 py-2 text-sm font-semibold text-pend">El local no está recibiendo pedidos por ahora.</p>
        ) : null}
      </header>

      <div className="sticky top-[57px] z-10 -mx-4 mb-4 flex gap-2 overflow-x-auto bg-paper/95 px-4 py-2 backdrop-blur [scrollbar-width:none] sm:mx-0 sm:px-0">
        {[null, ...categorias].map((c) => (
          <button
            key={c ?? "todo"}
            aria-pressed={filtro === c}
            onClick={() => setFiltro(c)}
            className={`btn whitespace-nowrap border ${filtro === c ? "border-ink bg-ink text-white" : "border-line bg-card"}`}
          >
            {c ?? "Todo"}
          </button>
        ))}
      </div>

      {categorias.filter((c) => !filtro || c === filtro).map((c) => (
        <section key={c} className="mb-8" aria-labelledby={`c-${c}`}>
          <h2 id={`c-${c}`} className="border-b-2 border-ink pb-2 text-2xl font-bold">{c}</h2>
          <ul>
            {platos.filter((p) => p.categoria === c).map((p) => (
              <li key={p.id} className="flex items-center gap-4 border-b border-dotted border-line py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{p.nombre}</p>
                  {p.descripcion ? <p className="text-sm text-muted">{p.descripcion}</p> : null}
                </div>
                <span className="num font-semibold">{formatoCLP(p.precio)}</span>
                {puedePedir ? (
                  <div className="flex items-center gap-1.5">
                    {carrito[p.id] ? (
                      <>
                        <button onClick={() => sumar(p.id, -1)} className="size-9 rounded-full border border-line text-lg font-bold" aria-label={`Quitar ${p.nombre}`}>−</button>
                        <output className="num w-5 text-center font-bold">{carrito[p.id]}</output>
                      </>
                    ) : null}
                    <button onClick={() => sumar(p.id, 1)} className="size-9 rounded-full bg-primary text-lg font-bold text-white" aria-label={`Agregar ${p.nombre}`}>+</button>
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ))}

      {estado ? (
        <p role={estado.tipo === "error" ? "alert" : "status"} className={`fixed inset-x-4 bottom-24 z-20 mx-auto max-w-md rounded-xl px-4 py-3 text-center text-sm font-semibold shadow-lg ${estado.tipo === "error" ? "bg-alert-bg text-alert" : "bg-ready-bg text-ready"}`}>
          {estado.texto}
        </p>
      ) : null}

      {puedePedir && unidades > 0 ? (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-card/95 px-4 py-3 backdrop-blur" style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}>
          <div className="mx-auto flex max-w-3xl items-center gap-3">
            <p className="min-w-0 flex-1 font-semibold">{unidades} {unidades === 1 ? "plato" : "platos"} · <span className="num">{formatoCLP(total)}</span></p>
            <button onClick={() => setCarrito({})} className="btn btn-ghost">Vaciar</button>
            <button onClick={enviar} disabled={enviando} className="btn btn-primary !px-6 !py-3">{enviando ? "Enviando…" : "Enviar pedido"}</button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
