import { repo } from "@/lib/data/repo";
import { getSesion, accesoAlLocal } from "@/lib/auth/servidor";
import { PUEDE_ACCION } from "@/lib/auth/permisos";
import { error, manejar, ok } from "@/lib/api";

type Ctx = { params: Promise<{ solicitudId: string }> };

// PATCH: marca el aviso como atendido.
export async function PATCH(_req: Request, { params }: Ctx) {
  return manejar(async () => {
    const { solicitudId } = await params;
    const sesion = await getSesion();
    const s = await repo.obtenerSolicitud(solicitudId);
    if (!s || !PUEDE_ACCION.atenderSolicitud(sesion) || !accesoAlLocal(sesion, s.local_id)) return error("Sin acceso.", 403);
    return ok(await repo.atenderSolicitud(solicitudId));
  });
}
