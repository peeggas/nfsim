"use client";
import { useState } from "react";
import { api } from "@/lib/cliente-api";
import { formatoCLP } from "@/lib/format";
import type { Local, Plato } from "@/types";

export function MenuAdmin({ local, inicial }: { local: Local; inicial: Plato[] }) {
  const [platos, setPlatos] = useState(inicial);
  const [error, setError] = useState("");
  const categorias = [...new Set(platos.map((p) => p.categoria))];

  async function alternar(p: Plato) {
    setError("");
    const disponible = !p.disponible;
    setPlatos((l) => l.map((x) => (x.id === p.id ? { ...x, disponible } : x)));
    try {
      await api(`/api/locales/${local.id}/platos/${p.id}`, "PATCH", { disponible });
    } catch (e) {
      setPlatos((l) => l.map((x) => (x.id === p.id ? { ...x, disponible: !disponible } : x)));
      setError((e as Error).message);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_18rem]">
      <div className="grid min-w-0 grid-cols-1 gap-6">
        {error ? <p role="alert" className="rounded-xl bg-alert-bg px-4 py-2 text-sm font-semibold text-alert">{error}</p> : null}
        {categorias.map((c) => (
          <section key={c} className="panel" aria-labelledby={`cat-${c}`}>
            <h2 id={`cat-${c}`} className="text-lg font-bold">{c}</h2>
            <ul className="mt-2 divide-y divide-line">
              {platos.filter((p) => p.categoria === c).map((p) => (
                <li key={p.id} className="flex items-center gap-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{p.nombre}</p>
                    {p.descripcion ? <p className="truncate text-sm text-muted">{p.descripcion}</p> : null}
                  </div>
                  <span className="num w-24 text-right font-semibold">{formatoCLP(p.precio)}</span>
                  <button
                    role="switch"
                    aria-checked={p.disponible}
                    aria-label={`${p.nombre} disponible`}
                    onClick={() => alternar(p)}
                    className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${p.disponible ? "bg-ready" : "bg-line"}`}
                  >
                    <span className={`absolute top-1 size-5 rounded-full bg-white shadow transition-[left] ${p.disponible ? "left-6" : "left-1"}`} />
                  </button>
                  <span className={`hidden w-20 text-sm font-semibold sm:block ${p.disponible ? "text-ready" : "text-muted"}`}>
                    {p.disponible ? "Disponible" : "Agotado"}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <aside className="panel h-fit lg:sticky lg:top-20">
        <h2 className="text-lg font-bold">Enlaces de las mesas</h2>
        <p className="mt-1 text-sm text-muted">
          Cada tarjeta NFC o QR abre la carta con su número de mesa. Ejemplos:
        </p>
        <ul className="mt-3 grid gap-1.5 text-sm">
          {Array.from({ length: Math.min(local.mesas, 6) }, (_, k) => k + 1).map((n) => (
            <li key={n} className="flex justify-between gap-2 rounded-lg bg-surface px-3 py-1.5">
              <span className="font-semibold">Mesa {n}</span>
              <code className="truncate text-muted">/menu?mesa={n}</code>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-muted">Dirección completa: nfsim.cl/locales/{local.id}/menu?mesa=N</p>
      </aside>
    </div>
  );
}
