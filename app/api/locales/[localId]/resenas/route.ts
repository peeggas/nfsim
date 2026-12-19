import { repo } from "@/lib/data/repo";
import { getSesion, accesoAlLocal } from "@/lib/auth/servidor";
import { error, leerJSON, manejar, ok } from "@/lib/api";
import type { Rating } from "@/types";

type Ctx = { params: Promise<{ localId: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  return manejar(async () => {
    const { localId } = await params;
    if (!accesoAlLocal(await getSesion(), localId)) return error("Sin acceso a este local.", 403);
    return ok(await repo.listarResenas(localId));
  });
}

// POST /api/locales/:localId/resenas  { rating, comentario, plato_id? }
export async function POST(req: Request, { params }: Ctx) {
  return manejar(async () => {
    const { localId } = await params;
    if (!accesoAlLocal(await getSesion(), localId)) return error("Sin acceso a este local.", 403);
    const b = await leerJSON<{ rating: number; comentario?: string; plato_id?: string | null }>(req);
    const resena = await repo.crearResena(localId, {
      rating: Number(b.rating) as Rating,
      comentario: String(b.comentario ?? ""),
      plato_id: b.plato_id || null,
    });
    return ok(resena, 201);
  });
}
