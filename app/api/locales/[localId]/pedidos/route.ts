import { repo } from "@/lib/data/repo";
import { getSesion, accesoAlLocal } from "@/lib/auth/servidor";
import { PUEDE_ACCION } from "@/lib/auth/permisos";
import { error, leerJSON, manejar, ok } from "@/lib/api";
import { ESTADOS_PEDIDO, type EstadoPedido, type NuevoPedidoInput } from "@/types";

type Ctx = { params: Promise<{ localId: string }> };

// GET /api/locales/:localId/pedidos?estados=pendiente,cocinando&mesa=4
export async function GET(req: Request, { params }: Ctx) {
  return manejar(async () => {
    const { localId } = await params;
    const sesion = await getSesion();
    if (!accesoAlLocal(sesion, localId)) return error("Sin acceso a este local.", 403);
    const url = new URL(req.url);
    const estados = url.searchParams.get("estados")?.split(",")
      .filter((e): e is EstadoPedido => (ESTADOS_PEDIDO as readonly string[]).includes(e));
    let mesa = url.searchParams.has("mesa") ? Number(url.searchParams.get("mesa")) : undefined;
    // El cliente solo ve los pedidos de su mesa.
    if (sesion!.rol === "cliente") mesa = sesion!.mesa;
    return ok(await repo.listarPedidos(localId, { estados: estados?.length ? estados : undefined, mesa }));
  });
}

// POST /api/locales/:localId/pedidos  { mesa, items: [{ plato_id, cantidad, notas }] }
export async function POST(req: Request, { params }: Ctx) {
  return manejar(async () => {
    const { localId } = await params;
    const sesion = await getSesion();
    if (!PUEDE_ACCION.crearPedido(sesion) || !accesoAlLocal(sesion, localId)) return error("No puedes crear pedidos aquí.", 403);
    const body = await leerJSON<NuevoPedidoInput>(req);
    const mesa = sesion!.rol === "cliente" ? sesion!.mesa! : Number(body.mesa);
    const meseroId = sesion!.rol === "mesero" ? sesion!.usuario_id : null;
    const pedido = await repo.crearPedido(localId, { mesa, items: body.items ?? [] }, meseroId);
    return ok(pedido, 201);
  });
}
