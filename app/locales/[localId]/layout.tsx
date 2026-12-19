import Link from "next/link";
import { notFound } from "next/navigation";
import { repo } from "@/lib/data/repo";
import { getSesion } from "@/lib/auth/servidor";
import { PERMISOS, TITULO_SECCION, rutaDe, puede, type Seccion } from "@/lib/auth/permisos";
import { BarraSuperior } from "@/components/BarraSuperior";
import { NavLocal } from "@/components/NavLocal";
import { LocalBadge } from "@/components/ui";

// Layout compartido de un local: la navegación muestra solo lo que el rol puede abrir.
export default async function LocalLayout({ children, params }: { children: React.ReactNode; params: Promise<{ localId: string }> }) {
  const { localId } = await params;
  const [local, sesion] = await Promise.all([repo.obtenerLocal(localId), getSesion()]);
  if (!local) notFound();

  const secciones = (Object.keys(TITULO_SECCION) as Seccion[])
    .filter((s): s is Exclude<Seccion, "locales"> => s !== "locales")
    .filter((s) => sesion && PERMISOS[sesion.rol].includes(s) && puede(sesion, s, localId));
  const enlaces = secciones.map((s) => ({ href: rutaDe(localId, s), titulo: TITULO_SECCION[s], externo: s === "pro" }));
  // La carta original de Café Meridiano también se abre desde su local.
  if (localId === "cafe-meridiano" && sesion && sesion.rol !== "cocina")
    enlaces.push({ href: `/locales/${localId}/carta`, titulo: "Carta Café Meridiano", externo: true });

  return (
    <>
      <BarraSuperior sesion={sesion}>
        {sesion?.rol === "admin" ? (
          <Link href="/locales" className="hidden text-sm text-muted hover:text-ink sm:inline">Locales /</Link>
        ) : null}
        <span className="truncate font-display text-lg font-bold">{local.nombre}</span>
        {sesion?.rol === "cliente" && sesion.mesa ? (
          <span className="rounded-full bg-primary px-2.5 py-0.5 text-xs font-bold text-white">Mesa {sesion.mesa}</span>
        ) : (
          <LocalBadge estado={local.estado} />
        )}
      </BarraSuperior>
      {enlaces.length > 1 ? <NavLocal enlaces={enlaces} /> : null}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>
    </>
  );
}
