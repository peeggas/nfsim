import { repo } from "@/lib/data/repo";
import { getSesion, accesoAlLocal } from "@/lib/auth/servidor";
import { PUEDE_ACCION } from "@/lib/auth/permisos";
import { error, leerJSON, manejar, ok } from "@/lib/api";
import type { EstadoPedido, Rol } from "@/types";

type Ctx = { params: Promise<{ pedidoId: string }> };

/** Cambios de estado que puede hacer cada rol (desde → hacia). */
const GESTION: Partial<Record<EstadoPedido, EstadoPedido[]>> = {
  pendiente: ["cocinando", "listo", "entregado"],
  cocinando: ["pendiente", "listo", "entregado"],
  listo: ["cocinando", "entregado"],
  entregado: ["listo"],
};
const TRANSICIONES: Record<Exclude<Rol, "cliente">, Partial<Record<EstadoPedido, EstadoPedido[]>>> = {
  cocina: { pendiente: ["cocinando"], cocinando: ["listo", "pendiente"], listo: ["cocinando"] },
  mesero: { listo: ["entregado"], entregado: ["listo"] },
  admin: GESTION,
  dueno: GESTION,
};

// PATCH /api/pedidos/:pedidoId  { estado }
export async function PATCH(req: Request, { params }: Ctx) {
  return manejar(async () => {
    const { pedidoId } = await params;
    const sesion = await getSesion();
    if (!PUEDE_ACCION.cambiarEstado(sesion)) return error("No puedes cambiar pedidos.", 403);
    const pedido = await repo.obtenerPedido(pedidoId);
    if (!pedido || !accesoAlLocal(sesion, pedido.local_id)) return error("El pedido no existe.", 404);
    const { estado } = await leerJSON<{ estado: EstadoPedido }>(req);
    const permitidos = TRANSICIONES[sesion!.rol as Exclude<Rol, "cliente">][pedido.estado] ?? [];
    if (!permitidos.includes(estado))
      return error(`No puedes pasar un pedido de "${pedido.estado}" a "${estado}".`, 409);
    return ok(await repo.cambiarEstado(pedidoId, estado));
  });
}
