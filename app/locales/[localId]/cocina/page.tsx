import { notFound } from "next/navigation";
import { repo } from "@/lib/data/repo";
import { KitchenBoard } from "./KitchenBoard";

export const metadata = { title: "Cocina" };
export const dynamic = "force-dynamic";

// COCINA: pantalla KDS. Pendiente → Cocinando → Listo.
export default async function CocinaPage({ params }: { params: Promise<{ localId: string }> }) {
  const { localId } = await params;
  const local = await repo.obtenerLocal(localId);
  if (!local) notFound();
  const pedidos = await repo.listarPedidos(localId, { estados: ["pendiente", "cocinando", "listo"] });
  return <KitchenBoard localId={localId} inicial={pedidos} ahoraServidor={Date.now()} />;
}
