import { notFound } from "next/navigation";
import { repo } from "@/lib/data/repo";
import { getSesion } from "@/lib/auth/servidor";
import { Encabezado, Estrellas, Vacio } from "@/components/ui";
import { fechaLocal, hora } from "@/lib/format";
import { ResenaForm } from "./ResenaForm";

export const metadata = { title: "Reseñas" };
export const dynamic = "force-dynamic";

// RESEÑAS: listado y envío de valoraciones de 1 a 5 estrellas.
export default async function ResenasPage({ params }: { params: Promise<{ localId: string }> }) {
  const { localId } = await params;
  const [local, resenas, platos, sesion] = await Promise.all([
    repo.obtenerLocal(localId), repo.listarResenas(localId), repo.listarPlatos(localId), getSesion(),
  ]);
  if (!local) notFound();
  const n = resenas.length;
  const promedio = n ? resenas.reduce((s, r) => s + r.rating, 0) / n : 0;
  const conteo = [5, 4, 3, 2, 1].map((k) => ({ k, c: resenas.filter((r) => r.rating === k).length }));
  const nombrePlato = (id: string | null) => (id ? platos.find((p) => p.id === id)?.nombre : null);

  return (
    <>
      <Encabezado titulo="Reseñas" texto={sesion?.rol === "cliente" ? "Cuéntanos cómo te fue. Tu reseña la ve el equipo del local." : `Opiniones de los clientes de ${local.nombre}.`} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_22rem]">
        <section className="grid min-w-0 grid-cols-1 content-start gap-4" aria-label="Reseñas recibidas">
          <div className="panel flex flex-wrap items-center gap-6">
            <div>
              <p className="num font-display text-5xl font-bold">{n ? promedio.toFixed(1) : "–"}</p>
              {n ? <Estrellas valor={promedio} /> : null}
              <p className="text-sm text-muted">{n} reseñas</p>
            </div>
            <ul className="grid flex-1 gap-1.5 text-sm" aria-label="Distribución">
              {conteo.map(({ k, c }) => (
                <li key={k} className="grid grid-cols-[1.5rem_1fr_2rem] items-center gap-2">
                  <span className="num">{k}★</span>
                  <span className="h-2 overflow-hidden rounded-full bg-surface"><span className="block h-full rounded-full bg-[#e3a008]" style={{ width: `${n ? (c / n) * 100 : 0}%` }} /></span>
                  <span className="num text-right text-muted">{c}</span>
                </li>
              ))}
            </ul>
          </div>
          {n === 0 ? <Vacio titulo="Aún no hay reseñas" /> : (
            <ul className="grid gap-3">
              {resenas.map((r) => (
                <li key={r.id} className="panel">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Estrellas valor={r.rating} />
                    <span className="num text-xs text-muted">{fechaLocal(r.created_at)} · {hora(r.created_at)}</span>
                  </div>
                  {r.comentario ? <p className="mt-2">{r.comentario}</p> : <p className="mt-2 text-sm italic text-muted">Sin comentario.</p>}
                  {nombrePlato(r.plato_id) ? <p className="mt-2 text-xs font-semibold text-muted">Sobre: {nombrePlato(r.plato_id)}</p> : null}
                </li>
              ))}
            </ul>
          )}
        </section>
        <ResenaForm localId={localId} platos={platos.map((p) => ({ id: p.id, nombre: p.nombre }))} />
      </div>
    </>
  );
}
