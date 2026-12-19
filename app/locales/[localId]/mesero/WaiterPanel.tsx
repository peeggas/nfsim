"use client";
import { useMemo, useState } from "react";
import { usePolling, useReloj } from "@/hooks/usePolling";
import { api } from "@/lib/cliente-api";
import { ETIQUETA_SOLICITUD, formatoCLP, transcurrido } from "@/lib/format";
import { EstadoBadge, MESA_ESTILO } from "@/components/ui";
import type { EstadoMesa, Local, PedidoDetalle, Plato, SolicitudMesa } from "@/types";

type Linea = { cantidad: number; notas: string };

export function WaiterPanel({
  local, platos, pedidosIniciales, solicitudesIniciales, nombre, ahoraServidor,
}: {
  local: Local;
  platos: Plato[];
  pedidosIniciales: PedidoDetalle[];
  solicitudesIniciales: SolicitudMesa[];
  nombre: string;
  ahoraServidor: number;
}) {
  const base = `/api/locales/${local.id}`;
  const ped = usePolling<PedidoDetalle[]>(`${base}/pedidos?estados=pendiente,cocinando,listo`, pedidosIniciales, 4000);
  const sol = usePolling<SolicitudMesa[]>(`${base}/solicitudes`, solicitudesIniciales, 4000);
  const ahora = useReloj(20_000, ahoraServidor);

  const categorias = useMemo(() => [...new Set(platos.map((p) => p.categoria))], [platos]);
  const [categoria, setCategoria] = useState(categorias[0] ?? "");
  const [mesa, setMesa] = useState<number | null>(null);
  const [carrito, setCarrito] = useState<Record<string, Linea>>({});
  const [enviando, setEnviando] = useState(false);
  const [mensaje, setMensaje] = useState<{ tipo: "ok" | "error"; texto: string } | null>(null);

  const estadoMesa = (n: number): EstadoMesa => {
    const activos = ped.data.filter((p) => p.mesa === n);
    if (sol.data.some((s) => s.mesa === n) || activos.some((p) => p.estado === "listo")) return "atencion";
    return activos.length ? "ocupada" : "libre";
  };

  const lineas = Object.entries(carrito).filter(([, l]) => l.cantidad > 0);
  const total = lineas.reduce((s, [id, l]) => s + l.cantidad * (platos.find((p) => p.id === id)?.precio ?? 0), 0);

  function cambiar(id: string, delta: number) {
    setMensaje(null);
    setCarrito((c) => {
      const l = c[id] ?? { cantidad: 0, notas: "" };
      return { ...c, [id]: { ...l, cantidad: Math.max(0, Math.min(50, l.cantidad + delta)) } };
    });
  }

  async function enviar() {
    if (!mesa || !lineas.length) return;
    setEnviando(true);
    setMensaje(null);
    try {
      const p = await api<PedidoDetalle>(`${base}/pedidos`, "POST", {
        mesa,
        items: lineas.map(([plato_id, l]) => ({ plato_id, cantidad: l.cantidad, notas: l.notas || null })),
      });
      ped.setData([p, ...ped.data]);
      setCarrito({});
      setMensaje({ tipo: "ok", texto: `Pedido enviado a cocina para la mesa ${mesa}.` });
    } catch (e) {
      setMensaje({ tipo: "error", texto: (e as Error).message });
    } finally {
      setEnviando(false);
    }
  }

  async function entregar(p: PedidoDetalle) {
    ped.setData(ped.data.filter((x) => x.id !== p.id));
    try {
      await api(`/api/pedidos/${p.id}`, "PATCH", { estado: "entregado" });
    } catch (e) {
      setMensaje({ tipo: "error", texto: (e as Error).message });
    }
    void ped.recargar();
  }

  async function atender(s: SolicitudMesa) {
    sol.setData(sol.data.filter((x) => x.id !== s.id));
    try {
      await api(`/api/solicitudes/${s.id}`, "PATCH", {});
    } catch (e) {
      setMensaje({ tipo: "error", texto: (e as Error).message });
    }
    void sol.recargar();
  }

  const listos = ped.data.filter((p) => p.estado === "listo");
  const enCurso = ped.data.filter((p) => p.estado !== "listo");

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold sm:text-4xl">Pedidos de sala</h1>
          <p className="text-muted">{nombre ? `${nombre} · ` : ""}Elige la mesa, suma los platos y envíalos a cocina.</p>
        </div>
        <p className="text-sm text-muted" role="status">
          {ped.error || sol.error ? <span className="font-semibold text-alert">Sin conexión: reintentando…</span> : "En vivo · cada 4 s"}
        </p>
      </div>
      {local.estado !== "abierto" ? (
        <p className="mb-4 rounded-xl bg-pend-bg px-4 py-2 text-sm font-semibold text-pend">
          El local está {local.estado}: la cocina no recibe pedidos nuevos.
        </p>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.5fr_1fr]">
        {/* Toma de pedidos */}
        <div className="grid min-w-0 grid-cols-1 gap-6">
          <section className="panel" aria-labelledby="mesa-t">
            <h2 id="mesa-t" className="text-lg font-bold">1. Mesa</h2>
            <ul className="mt-3 grid grid-cols-5 gap-2 sm:grid-cols-8 lg:grid-cols-10">
              {Array.from({ length: local.mesas }, (_, k) => k + 1).map((n) => (
                <li key={n}>
                  <button
                    onClick={() => setMesa(n)}
                    aria-pressed={mesa === n}
                    aria-label={`Mesa ${n}`}
                    className={`num flex aspect-square w-full items-center justify-center rounded-xl border text-lg font-bold transition ${
                      mesa === n ? "border-primary bg-primary text-white" : MESA_ESTILO[estadoMesa(n)]
                    }`}
                  >
                    {n}
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section className="panel" aria-labelledby="carta-t">
            <h2 id="carta-t" className="text-lg font-bold">2. Platos</h2>
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]" role="tablist" aria-label="Categorías">
              {categorias.map((c) => (
                <button
                  key={c}
                  role="tab"
                  aria-selected={c === categoria}
                  onClick={() => setCategoria(c)}
                  className={`btn whitespace-nowrap border ${c === categoria ? "border-ink bg-ink text-white" : "border-line bg-card text-ink"}`}
                >
                  {c}
                </button>
              ))}
            </div>
            <ul className="mt-3 divide-y divide-line">
              {platos.filter((p) => p.categoria === categoria).map((p) => {
                const l = carrito[p.id];
                return (
                  <li key={p.id} className="py-3">
                    <div className="flex items-center gap-3">
                      <div className="min-w-0 flex-1">
                        <p className={`font-semibold ${p.disponible ? "" : "text-muted line-through"}`}>{p.nombre}</p>
                        <p className="num text-sm text-muted">{formatoCLP(p.precio)}{p.disponible ? "" : " · agotado"}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button onClick={() => cambiar(p.id, -1)} disabled={!l?.cantidad} className="size-10 rounded-full border border-line text-xl font-bold disabled:opacity-30" aria-label={`Quitar ${p.nombre}`}>−</button>
                        <output className="num w-6 text-center text-lg font-bold" aria-live="polite">{l?.cantidad ?? 0}</output>
                        <button onClick={() => cambiar(p.id, 1)} disabled={!p.disponible} className="size-10 rounded-full border border-primary bg-primary-soft text-xl font-bold text-primary disabled:opacity-30" aria-label={`Agregar ${p.nombre}`}>+</button>
                      </div>
                    </div>
                    {l?.cantidad ? (
                      <input
                        value={l.notas}
                        onChange={(e) => setCarrito((c) => ({ ...c, [p.id]: { ...l, notas: e.target.value } }))}
                        placeholder="Nota para cocina (opcional)"
                        maxLength={140}
                        className="field mt-2"
                        aria-label={`Nota para ${p.nombre}`}
                      />
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="panel sticky bottom-3 z-10 shadow-[0_12px_30px_-18px_rgba(18,22,28,.5)]" aria-label="Resumen del pedido">
            <div className="flex flex-wrap items-center gap-3">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{mesa ? `Mesa ${mesa}` : "Sin mesa elegida"} · {lineas.reduce((s, [, l]) => s + l.cantidad, 0)} platos</p>
                <p className="num text-sm text-muted">{formatoCLP(total)}</p>
              </div>
              {lineas.length ? <button onClick={() => setCarrito({})} className="btn btn-ghost">Vaciar</button> : null}
              <button onClick={enviar} disabled={!mesa || !lineas.length || enviando} className="btn btn-primary !px-6 !py-3">
                {enviando ? "Enviando…" : "Enviar a cocina"}
              </button>
            </div>
            {mensaje ? (
              <p role={mensaje.tipo === "error" ? "alert" : "status"} className={`mt-3 text-sm font-semibold ${mensaje.tipo === "error" ? "text-alert" : "text-ready"}`}>
                {mensaje.texto}
              </p>
            ) : null}
          </section>
        </div>

        {/* Entregas y avisos */}
        <aside className="grid min-w-0 grid-cols-1 content-start gap-6">
          <section className="panel" aria-labelledby="avisos-t">
            <h2 id="avisos-t" className="flex items-center justify-between text-lg font-bold">
              Avisos de mesas <span className="num rounded-full bg-alert-bg px-2.5 text-sm text-alert">{sol.data.length}</span>
            </h2>
            <ul className="mt-3 grid gap-2">
              {sol.data.length === 0 ? <li className="text-sm text-muted">Ninguna mesa está esperando.</li> : sol.data.map((s) => (
                <li key={s.id} className="flex items-center gap-3 rounded-xl bg-alert-bg/60 px-3 py-2">
                  <span className="min-w-0 flex-1">
                    <b>Mesa {s.mesa}</b> · {ETIQUETA_SOLICITUD[s.tipo]}
                    <span className="block text-xs text-muted">hace {transcurrido(s.created_at, ahora)}</span>
                  </span>
                  <button onClick={() => atender(s)} className="btn btn-outline">Atendido</button>
                </li>
              ))}
            </ul>
          </section>

          <section className="panel" aria-labelledby="listos-t">
            <h2 id="listos-t" className="flex items-center justify-between text-lg font-bold">
              Para entregar <span className="num rounded-full bg-ready-bg px-2.5 text-sm text-ready">{listos.length}</span>
            </h2>
            <ul className="mt-3 grid gap-2">
              {listos.length === 0 ? <li className="text-sm text-muted">La cocina no tiene pedidos listos.</li> : listos.map((p) => (
                <li key={p.id} className="rounded-xl border border-ready/30 bg-ready-bg/50 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <b className="font-display text-lg">Mesa {p.mesa}</b>
                    <button onClick={() => entregar(p)} className="btn btn-primary">Entregar</button>
                  </div>
                  <p className="mt-1 text-sm">{p.items.map((i) => `${i.cantidad}× ${i.plato.nombre}`).join(", ")}</p>
                </li>
              ))}
            </ul>
          </section>

          <section className="panel" aria-labelledby="curso-t">
            <h2 id="curso-t" className="text-lg font-bold">En cocina</h2>
            <ul className="mt-3 divide-y divide-line text-sm">
              {enCurso.length === 0 ? <li className="py-2 text-muted">Sin pedidos en preparación.</li> : enCurso.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-2 py-2">
                  <span><b>Mesa {p.mesa}</b> <span className="text-muted">· {transcurrido(p.created_at, ahora)}</span></span>
                  <EstadoBadge estado={p.estado} />
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
