// Entrega una página HTML de /public tal cual (landing, demo, NFSim Pro, carta de Café Meridiano).
// En Cloudflare se lee desde el binding ASSETS; fuera de Cloudflare (npm run dev, next start)
// se pide al propio servidor, que sirve /public.
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { LOCAL_CAFETERIA } from "@/lib/cafeteria";

const enCloudflare = () => typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers";

export async function paginaEstatica(req: Request, ruta: string): Promise<Response> {
  const url = new URL(ruta, req.url);
  let res: Response | null = null;
  if (enCloudflare()) {
    try {
      res = (await getCloudflareContext().env.ASSETS?.fetch(url)) ?? null;
    } catch {
      res = null;
    }
  }
  if (!res?.ok) res = await fetch(url, { cache: "no-store" });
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
