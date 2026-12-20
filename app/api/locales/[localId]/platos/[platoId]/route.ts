import { repo } from "@/lib/data/repo";
import { getSesion, accesoAlLocal } from "@/lib/auth/servidor";
import { PUEDE_ACCION } from "@/lib/auth/permisos";
import { error, leerJSON, manejar, ok } from "@/lib/api";

type Ctx = { params: Promise<{ localId: string; platoId: string }> };

// PATCH /api/locales/:localId/platos/:platoId  { disponible }
export async function PATCH(req: Request, { params }: Ctx) {
  return manejar(async () => {
    const { localId, platoId } = await params;
    const sesion = await getSesion();
    if (!PUEDE_ACCION.editarCarta(sesion) || !accesoAlLocal(sesion, localId)) return error("Solo el dueño del local edita la carta.", 403);
    const { disponible } = await leerJSON<{ disponible: boolean }>(req);
    if (typeof disponible !== "boolean") return error("Falta el campo disponible.");
    const plato = await repo.cambiarDisponible(localId, platoId, disponible);
    return plato ? ok(plato) : error("El plato no existe.", 404);
  });
}
