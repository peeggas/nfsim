import { repo } from "@/lib/data/repo";
import { getSesion, accesoAlLocal } from "@/lib/auth/servidor";
import { PUEDE_ACCION } from "@/lib/auth/permisos";
import { error, leerJSON, manejar, ok } from "@/lib/api";
import type { TipoSolicitud } from "@/types";

type Ctx = { params: Promise<{ localId: string }> };

// GET: avisos abiertos de las mesas (mesero, cocina y admin).
export async function GET(_req: Request, { params }: Ctx) {
  return manejar(async () => {
    const { localId } = await params;
    const sesion = await getSesion();
    if (!PUEDE_ACCION.verOperacion(sesion) || !accesoAlLocal(sesion, localId)) return error("Sin acceso.", 403);
    return ok(await repo.listarSolicitudes(localId));
  });
}

// POST { tipo: "mesero" | "cuenta", mesa? }: el cliente usa su mesa de la sesión.
export async function POST(req: Request, { params }: Ctx) {
  return manejar(async () => {
    const { localId } = await params;
    const sesion = await getSesion();
    if (!accesoAlLocal(sesion, localId)) return error("Sin acceso a este local.", 403);
    const b = await leerJSON<{ tipo: TipoSolicitud; mesa?: number }>(req);
    if (b.tipo !== "mesero" && b.tipo !== "cuenta") return error("Tipo de solicitud no válido.");
    const mesa = sesion!.rol === "cliente" ? sesion!.mesa! : Number(b.mesa);
    const local = await repo.obtenerLocal(localId);
    if (!local || !Number.isInteger(mesa) || mesa < 1 || mesa > local.mesas) return error("Mesa no válida.");
    return ok(await repo.crearSolicitud(localId, mesa, b.tipo), 201);
  });
}
