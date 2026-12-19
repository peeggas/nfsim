import { notFound } from "next/navigation";
import { repo } from "@/lib/data/repo";
import { getSesion } from "@/lib/auth/servidor";
import { WaiterPanel } from "./WaiterPanel";

export const metadata = { title: "Mesero" };
export const dynamic = "force-dynamic";

// MESERO - Pedidos: toma de pedidos, mesas y entrega.
export default async function MeseroPage({ params }: { params: Promise<{ localId: string }> }) {
  const { localId } = await params;
  const local = await repo.obtenerLocal(localId);
  if (!local) notFound();
  const [platos, pedidos, solicitudes, sesion] = await Promise.all([
    repo.listarPlatos(localId),
    repo.listarPedidos(localId, { estados: ["pendiente", "cocinando", "listo"] }),
    repo.listarSolicitudes(localId),
    getSesion(),
  ]);
  return (
    <WaiterPanel
      local={local}
      platos={platos}
      pedidosIniciales={pedidos}
      solicitudesIniciales={solicitudes}
      nombre={sesion?.nombre ?? ""}
      ahoraServidor={Date.now()}
    />
  );
}
