// Entrega una página HTML de /public tal cual (landing, demo, NFSim Pro, carta de Café Meridiano).
// En Cloudflare se lee desde el binding ASSETS; en `next dev` se pide al propio servidor.
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { LOCAL_CAFETERIA } from "@/lib/cafeteria";

export async function paginaEstatica(req: Request, ruta: string): Promise<Response> {
  const url = new URL(ruta, req.url);
  let res: Response;
  try {
    const assets = getCloudflareContext().env.ASSETS;
    if (!assets) throw new Error("sin ASSETS");
    res = await assets.fetch(url);
  } catch {
    res = await fetch(url);
  }
  if (!res.ok) return new Response("No encontrado", { status: 404 });
  return new Response(res.body, {
    status: 200,
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=300" },
  });
}

/** La carta y la sala originales solo existen para Café Meridiano. */
export function esCafeteria(localId: string) {
  return localId === LOCAL_CAFETERIA;
}
