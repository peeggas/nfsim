import Link from "next/link";
import { notFound } from "next/navigation";
import { resumenLocal } from "@/lib/data/queries";
import { repo } from "@/lib/data/repo";
import { AutoRefresh } from "@/components/AutoRefresh";
import { Badge, Encabezado, EstadoBadge, Estrellas, MESA_ESTILO, Stat, Vacio } from "@/components/ui";
import { ETIQUETA_SOLICITUD, formatoCLP, hora, transcurrido } from "@/lib/format";
import { rutaDe } from "@/lib/auth/permisos";
import { ESTADOS_PEDIDO } from "@/types";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ localId: string }> }) {
  const local = await repo.obtenerLocal((await params).localId);
  return { title: local ? `Dashboard ${local.nombre}` : "Dashboard" };
}

// DASHBOARD del local: ventas, pedidos activos y estado de mesas.
export default async function DashboardPage({ params }: { params: Promise<{ localId: string }> }) {
  const { localId } = await params;
  const r = await resumenLocal(localId);
  if (!r) notFound();
  const activos = await repo.listarPedidos(localId, { estados: ["pendiente", "cocinando", "listo"] });
  const ahora = Date.now();
  const enCurso = activos.length;
  const ocupadas = r.mesas.filter((m) => m.estado !== "libre").length;
  const maxTop = r.topPlatos[0]?.unidades ?? 1;
  const totalHoy = Math.max(1, r.pedidosHoy);

  return (
    <>
      <AutoRefresh ms={10_000} />
      <Encabezado
        titulo="Dashboard"
        texto={`Operación de hoy en ${r.local.nombre}. Se actualiza solo cada 10 segundos.`}
        acciones={
          <>
            <Link href={rutaDe(localId, "cocina")} className="btn btn-outline">Abrir cocina</Link>
            <a href={rutaDe(localId, "pro")} className="btn btn-primary">Vista NFSim Pro ↗</a>
          </>
        }
      />

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4" aria-label="Resumen de hoy">
        <Stat label="Ventas de hoy" valor={formatoCLP(r.ventasHoy)} detalle={`${r.pedidosHoy} pedidos`} />
        <Stat label="Ticket promedio" valor={formatoCLP(r.ticketPromedio)} />
        <Stat label="Pedidos en curso" valor={enCurso} detalle={`${r.pedidosPorEstado.listo} listos para entregar`} />
        <Stat
          label="Mesas ocupadas"
          valor={`${ocupadas}/${r.local.mesas}`}
          detalle={r.solicitudesAbiertas ? `${r.solicitudesAbiertas} avisos sin atender` : "Sin avisos pendientes"}
        />
      </section>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1.25fr_1fr]">
        <section className="panel" aria-labelledby="mesas-t">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="mesas-t" className="text-xl font-bold">Estado de mesas</h2>
            <div className="flex gap-2 text-xs">
              <Badge>Libre</Badge><Badge tono="cocinando">Ocupada</Badge><Badge tono="alerta">Requiere atención</Badge>
            </div>
          </div>
          <ul className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
            {r.mesas.map((m) => (
              <li key={m.numero} className={`flex aspect-square flex-col justify-between rounded-xl border p-2.5 ${MESA_ESTILO[m.estado]}`}>
                <span className="num font-display text-2xl font-bold leading-none">{m.numero}</span>
                <span className="text-[11px] font-semibold leading-tight">
                  {m.estado === "libre"
                    ? "Libre"
                    : m.solicitudes.length
                      ? m.solicitudes.map((s) => (s === "cuenta" ? "Cuenta" : "Mesero")).join(" · ")
                      : `${m.pedidosActivos} ${m.pedidosActivos === 1 ? "pedido" : "pedidos"}`}
                  {m.desde ? <span className="block font-normal opacity-80">{transcurrido(m.desde, ahora)}</span> : null}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="panel" aria-labelledby="estados-t">
          <h2 id="estados-t" className="text-xl font-bold">Pedidos de hoy por estado</h2>
          <ul className="mt-4 grid gap-3">
            {ESTADOS_PEDIDO.map((e) => (
              <li key={e} className="grid grid-cols-[6.5rem_1fr_2.5rem] items-center gap-3 text-sm">
                <EstadoBadge estado={e} />
                <span className="h-2 overflow-hidden rounded-full bg-surface">
                  <span className="block h-full rounded-full bg-primary" style={{ width: `${(r.pedidosPorEstado[e] / totalHoy) * 100}%` }} />
                </span>
                <b className="num text-right">{r.pedidosPorEstado[e]}</b>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex items-center justify-between border-t border-line pt-4">
            <span className="label">Valoración del local</span>
            {r.ratingPromedio ? (
              <span className="flex items-center gap-2">
                <b className="num text-xl">{r.ratingPromedio.toFixed(1)}</b>
                <Estrellas valor={r.ratingPromedio} />
                <span className="text-sm text-muted">({r.totalResenas})</span>
              </span>
            ) : <span className="text-sm text-muted">Sin reseñas</span>}
          </div>
        </section>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1.25fr_1fr]">
        <section className="panel min-w-0" aria-labelledby="activos-t">
          <div className="flex items-center justify-between gap-2">
            <h2 id="activos-t" className="text-xl font-bold">Pedidos activos</h2>
            <Link href={rutaDe(localId, "pedidos")} className="text-sm font-semibold text-primary hover:underline">Historial</Link>
          </div>
          {activos.length ? (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[30rem] text-sm">
                <thead className="text-left text-xs text-muted">
                  <tr><th className="py-2 pr-3 font-semibold">Mesa</th><th className="font-semibold">Platos</th><th className="font-semibold">Hora</th><th className="font-semibold">Estado</th><th className="text-right font-semibold">Total</th></tr>
                </thead>
                <tbody>
                  {activos.map((p) => (
                    <tr key={p.id} className="border-t border-line align-top">
                      <td className="num py-2.5 pr-3 font-bold">{p.mesa}</td>
                      <td className="py-2.5 pr-3">{p.items.map((i) => `${i.cantidad}× ${i.plato.nombre}`).join(", ")}</td>
                      <td className="num whitespace-nowrap py-2.5 pr-3 text-muted">{hora(p.created_at)}</td>
                      <td className="py-2.5 pr-3"><EstadoBadge estado={p.estado} /></td>
                      <td className="num py-2.5 text-right font-semibold">{formatoCLP(p.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <div className="mt-4"><Vacio titulo="Sin pedidos en curso" texto="Los pedidos nuevos aparecen aquí y en la cocina." /></div>}
        </section>

        <section className="panel" aria-labelledby="top-t">
          <div className="flex items-center justify-between gap-2">
            <h2 id="top-t" className="text-xl font-bold">Lo más pedido hoy</h2>
            <Link href={rutaDe(localId, "platos-top")} className="text-sm font-semibold text-primary hover:underline">Ranking</Link>
          </div>
          {r.topPlatos.length ? (
            <ol className="mt-4 grid gap-3">
              {r.topPlatos.map((t, i) => (
                <li key={t.plato.id} className="grid grid-cols-[1.5rem_1fr_auto] items-center gap-x-3 gap-y-1 text-sm">
                  <span className="num font-bold text-muted">{i + 1}</span>
                  <span className="truncate font-semibold">{t.plato.nombre}</span>
                  <span className="num text-muted">{t.unidades} uds.</span>
                  <span />
                  <span className="col-span-2 h-1.5 overflow-hidden rounded-full bg-surface">
                    <span className="block h-full rounded-full bg-sky" style={{ width: `${(t.unidades / maxTop) * 100}%` }} />
                  </span>
                </li>
              ))}
            </ol>
          ) : <div className="mt-4"><Vacio titulo="Aún no hay pedidos hoy" /></div>}
          {r.solicitudesAbiertas ? (
            <p className="mt-6 rounded-xl bg-alert-bg px-3 py-2 text-sm font-semibold text-alert">
              {r.mesas.filter((m) => m.solicitudes.length).map((m) => `Mesa ${m.numero}: ${m.solicitudes.map((s) => ETIQUETA_SOLICITUD[s].toLowerCase()).join(" y ")}`).join(" · ")}
            </p>
          ) : null}
        </section>
      </div>
    </>
  );
}
