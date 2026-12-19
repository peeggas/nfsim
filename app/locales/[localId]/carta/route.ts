import { esCafeteria, paginaEstatica } from "@/lib/estatico";

export async function GET(req: Request, ctx: { params: Promise<{ localId: string }> }) {
  const { localId } = await ctx.params;
  if (!esCafeteria(localId)) return new Response("No encontrado", { status: 404 });
  return paginaEstatica(req, "/static/cafeteria.html");
}
