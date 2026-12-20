import Link from "next/link";
import { repo } from "@/lib/data/repo";
import { resumenLocal } from "@/lib/data/queries";
import { redirect } from "next/navigation";
import { requerirSesion } from "@/lib/auth/servidor";
import { BarraSuperior } from "@/components/BarraSuperior";
import { AutoRefresh } from "@/components/AutoRefresh";
import { Encabezado, LocalBadge, Stat, Estrellas } from "@/components/ui";
import { formatoCLP } from "@/lib/format";
import { rutaDe } from "@/lib/auth/permisos";
import type { ResumenLocal } from "@/types";

export const metadata = { title: "Locales" };
export const dynamic = "force-dynamic";

// DASHBOARD - LOCALES: resumen de todos los locales (admin de NFSim) o de los de su empresa (dueño).
export default async function LocalesPage() {
  const sesion = await requerirSesion();
  if (sesion.demo) redirect(`/locales/${sesion.locales[0]}`);
  const admin = sesion.rol === "admin";
  const locales = admin
    ? await repo.listarLocales()
    : (await repo.listarLocales(sesion.empresa_id ? { empresaId: sesion.empresa_id } : {})).filter((l) => sesion.locales.includes(l.id));
  const resumenes = (await Promise.all(locales.map((l) => resumenLocal(l.id)))).filter((r): r is ResumenLocal => !!r);

  const ventas = resumenes.reduce((s, r) => s + r.ventasHoy, 0);
  const pedidos = resumenes.reduce((s, r) => s + r.pedidosHoy, 0);
  const activos = resumenes.reduce((s, r) => s + r.pedidosPorEstado.pendiente + r.pedidosPorEstado.cocinando + r.pedidosPorEstado.listo, 0);
  const avisos = resumenes.reduce((s, r) => s + r.solicitudesAbiertas, 0);

  return (
    <>
      <BarraSuperior sesion={sesion}>
        <span className="truncate text-sm font-semibold text-muted">{admin ? "Todos los clientes" : "Tus locales"}</span>
      </BarraSuperior>
      <AutoRefresh ms={15_000} />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <Encabezado
          titulo={admin ? "Locales" : "Tus locales"}
          texto={admin ? "Resumen de hoy en los locales de todos tus clientes. Elige un local para ver su operación." : "Resumen de hoy en tus sucursales. Elige un local para ver su operación."}
          acciones={admin ? <Link href="/admin" className="btn btn-primary">Clientes y cuentas</Link> : undefined}
        />
        {!resumenes.length ? (
          <p className="panel text-muted">{admin ? "Aún no tienes clientes. Crea el primero en Clientes y cuentas." : "Tu empresa aún no tiene locales activos."}</p>
        ) : null}

        <section className="grid grid-cols-2 gap-4 lg:grid-cols-4" aria-label="Totales de hoy">
          <Stat label="Ventas de hoy" valor={formatoCLP(ventas)} detalle={`${locales.length} locales`} />
          <Stat label="Pedidos de hoy" valor={pedidos} />
          <Stat label="Pedidos en curso" valor={activos} detalle="Pendientes, en cocina o listos" />
          <Stat label="Avisos de mesas" valor={avisos} detalle="Mesero o cuenta, sin atender" />
        </section>

        <ul className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {resumenes.map((r) => {
            const ocupadas = r.mesas.filter((m) => m.estado !== "libre").length;
            const enCurso = r.pedidosPorEstado.pendiente + r.pedidosPorEstado.cocinando + r.pedidosPorEstado.listo;
            return (
              <li key={r.local.id} className="panel flex flex-col gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-2xl font-bold">{r.local.nombre}</h2>
                    <p className="text-sm text-muted">{r.local.direccion}</p>
                  </div>
                  <LocalBadge estado={r.local.estado} />
                </div>
                <dl className="grid grid-cols-2 gap-3 text-sm">
                  <div><dt className="label">Ventas hoy</dt><dd className="num text-lg font-bold">{formatoCLP(r.ventasHoy)}</dd></div>
                  <div><dt className="label">Pedidos en curso</dt><dd className="num text-lg font-bold">{enCurso}</dd></div>
                  <div><dt className="label">Mesas ocupadas</dt><dd className="num text-lg font-bold">{ocupadas} de {r.local.mesas}</dd></div>
                  <div>
                    <dt className="label">Reseñas</dt>
                    <dd className="flex items-center gap-2 font-bold">
                      {r.ratingPromedio ? <><span className="num text-lg">{r.ratingPromedio.toFixed(1)}</span><Estrellas valor={r.ratingPromedio} tam="text-sm" /></> : "Sin reseñas"}
                    </dd>
                  </div>
                </dl>
                <div className="mt-auto flex flex-wrap gap-2 border-t border-line pt-4">
                  <Link href={rutaDe(r.local.id, "dashboard")} className="btn btn-primary">Abrir dashboard</Link>
                  <Link href={rutaDe(r.local.id, "cocina")} className="btn btn-outline">Cocina</Link>
                  <Link href={rutaDe(r.local.id, "mesero")} className="btn btn-outline">Mesero</Link>
                  <Link href={rutaDe(r.local.id, "menu")} className="btn btn-outline">Menú</Link>
                  {admin && r.local.empresa_id ? (
                    <Link href={`/admin/${r.local.empresa_id}`} className="btn btn-ghost">Cliente</Link>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      </main>
    </>
  );
}
