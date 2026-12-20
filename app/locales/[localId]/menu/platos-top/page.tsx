import { esGestor } from "@/lib/auth/permisos";
import { notFound } from "next/navigation";
import { repo } from "@/lib/data/repo";
import { rankingPlatos } from "@/lib/data/queries";
import { getSesion } from "@/lib/auth/servidor";
import { Encabezado, Vacio } from "@/components/ui";
import { formatoCLP } from "@/lib/format";

export const metadata = { title: "Platos top" };
export const dynamic = "force-dynamic";

// PLATOS - TOP: ranking de los platos más pedidos (los ingresos solo los ve el admin).
export default async function PlatosTopPage({ params }: { params: Promise<{ localId: string }> }) {
  const { localId } = await params;
  const [local, sesion] = await Promise.all([repo.obtenerLocal(localId), getSesion()]);
  if (!local) notFound();
  const ranking = await rankingPlatos(localId);
  const admin = esGestor(sesion);
  const max = ranking[0]?.unidades ?? 1;
  const unidades = ranking.reduce((s, r) => s + r.unidades, 0);
  const ingresos = ranking.reduce((s, r) => s + r.ingresos, 0);

  return (
    <>
      <Encabezado
        titulo={admin ? "Platos top" : "Lo más pedido"}
        texto={admin ? `Unidades e ingresos por plato en ${local.nombre}.` : `Los favoritos de quienes vienen a ${local.nombre}.`}
      />
      {admin ? (
        <div className="mb-6 grid grid-cols-2 gap-4 sm:max-w-md">
          <div className="panel"><p className="label">Unidades</p><p className="num font-display text-3xl font-bold">{unidades}</p></div>
          <div className="panel"><p className="label">Ingresos</p><p className="num font-display text-3xl font-bold">{formatoCLP(ingresos)}</p></div>
        </div>
      ) : null}
      <section className="panel">
        {ranking.length === 0 ? <Vacio titulo="Todavía no hay pedidos" /> : (
          <ol className="grid gap-4">
            {ranking.map((r, i) => (
              <li key={r.plato.id} className="grid grid-cols-[2rem_1fr_auto] items-center gap-x-4 gap-y-1.5">
                <span className={`num font-display text-xl font-bold ${i < 3 ? "text-primary" : "text-muted"}`}>{i + 1}</span>
                <div className="min-w-0">
                  <p className="truncate font-semibold">{r.plato.nombre}</p>
                  <p className="text-xs text-muted">{r.plato.categoria}</p>
                </div>
                <div className="num text-right text-sm">
                  <b>{r.unidades}</b> <span className="text-muted">uds.</span>
                  {admin ? <span className="block text-xs text-muted">{formatoCLP(r.ingresos)}</span> : null}
                </div>
                <span />
                <span className="col-span-2 h-2 overflow-hidden rounded-full bg-surface">
                  <span className="block h-full rounded-full bg-sky" style={{ width: `${(r.unidades / max) * 100}%` }} />
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );
}
