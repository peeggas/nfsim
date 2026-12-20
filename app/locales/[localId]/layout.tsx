import Link from "next/link";
import { notFound } from "next/navigation";
import { repo } from "@/lib/data/repo";
import { origenActual, requerirSesion } from "@/lib/auth/servidor";
import { PERMISOS, TITULO_SECCION, rutaDe, puede, type Seccion } from "@/lib/auth/permisos";
import { BarraSuperior } from "@/components/BarraSuperior";
import { NavLocal } from "@/components/NavLocal";
import { DemoBanner } from "@/components/DemoBanner";
import { LocalBadge } from "@/components/ui";

// Layout compartido de un local: la navegación muestra solo lo que el rol puede abrir.
export default async function LocalLayout({ children, params }: { children: React.ReactNode; params: Promise<{ localId: string }> }) {
  const { localId } = await params;
  const [local, sesion] = await Promise.all([repo.obtenerLocal(localId), requerirSesion()]);
  if (!local || (local.es_demo && !local.demo_expira)) notFound();

  const secciones = (Object.keys(TITULO_SECCION) as Seccion[])
    .filter((s): s is Exclude<Seccion, "locales"> => s !== "locales")
    .filter((s) => PERMISOS[sesion.rol].includes(s) && puede(sesion, s, localId));
  const enlaces = secciones.map((s) => ({ href: rutaDe(localId, s), titulo: TITULO_SECCION[s], externo: s === "pro" }));
  // La carta original de Café Meridiano también se abre desde su local.
  if (localId === "cafe-meridiano" && sesion.rol !== "cocina")
    enlaces.push({ href: `/locales/${localId}/carta`, titulo: "Carta Café Meridiano", externo: true });
  const verTodos = sesion.rol === "admin" || (sesion.rol === "dueno" && !sesion.demo && sesion.locales.length > 1);

  return (
    <>
      <BarraSuperior sesion={sesion}>
        {verTodos ? (
          <Link href="/locales" className="hidden text-sm text-muted hover:text-ink sm:inline">Locales /</Link>
        ) : null}
        <span className="truncate font-display text-lg font-bold">{local.nombre}</span>
        {sesion.rol === "cliente" && sesion.mesa ? (
          <span className="rounded-full bg-primary px-2.5 py-0.5 text-xs font-bold text-white">Mesa {sesion.mesa}</span>
        ) : (
          <LocalBadge estado={local.estado} />
        )}
      </BarraSuperior>
      {local.es_demo && sesion.demo ? <DemoBanner local={local} origen={await origenActual()} /> : null}
      {enlaces.length > 1 ? <NavLocal enlaces={enlaces} /> : null}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>
    </>
  );
}
