import { esGestor } from "@/lib/auth/permisos";
import Link from "next/link";
import { notFound } from "next/navigation";
import { repo } from "@/lib/data/repo";
import { getSesion } from "@/lib/auth/servidor";
import { Encabezado } from "@/components/ui";
import { MenuAdmin } from "./MenuAdmin";
import { MenuPublico } from "./MenuPublico";

export const metadata = { title: "Menú" };
export const dynamic = "force-dynamic";

// MENU: gestión de carta (admin) y carta pública del QR (cliente). El mesero la consulta.
export default async function MenuPage({
  params, searchParams,
}: { params: Promise<{ localId: string }>; searchParams: Promise<{ vista?: string }> }) {
  const { localId } = await params;
  const { vista } = await searchParams;
  const [local, platos, sesion] = await Promise.all([repo.obtenerLocal(localId), repo.listarPlatos(localId), getSesion()]);
  if (!local || !sesion) notFound();

  if (esGestor(sesion) && vista !== "publica") {
    return (
      <>
        <Encabezado
          titulo="Carta"
          texto="Marca los platos agotados: desaparecen de la carta del cliente y del mesero al instante."
          acciones={<Link href="?vista=publica" className="btn btn-outline">Ver como cliente</Link>}
        />
        <MenuAdmin local={local} inicial={platos} />
      </>
    );
  }

  const modo = sesion.rol === "cliente" ? "pedido" : "consulta";
  return (
    <>
      {esGestor(sesion) ? (
        <p className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-primary-soft px-4 py-2 text-sm font-semibold text-primary">
          Vista previa de la carta pública. Los clientes la abren con el QR de su mesa.
          <Link href={`/locales/${localId}/menu`} className="underline">Volver a la gestión</Link>
        </p>
      ) : null}
      <MenuPublico local={local} platos={platos.filter((p) => p.disponible)} modo={modo} mesa={sesion.mesa ?? null} />
    </>
  );
}
