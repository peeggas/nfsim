// Entrega una página HTML de /public (portada, demo y carta, panel Pro) en una URL limpia.
// En Cloudflare se lee desde el binding ASSETS; fuera de Cloudflare (next dev, next start)
// se pide al propio servidor, que sirve /public.
// Las páginas pesan varios MB: el navegador las guarda y solo pregunta si cambiaron (ETag).
import { getCloudflareContext } from "@opennextjs/cloudflare";

const enCloudflare = () => typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers";

export async function paginaEstatica(req: Request, archivo: string, extra: HeadersInit = {}): Promise<Response> {
  const url = new URL(archivo, req.url);
  const pedido = new Request(url, { headers: { "if-none-match": req.headers.get("if-none-match") ?? "" } });
  let res: Response | null = null;
  if (enCloudflare()) {
    try {
      res = (await getCloudflareContext().env.ASSETS?.fetch(pedido)) ?? null;
    } catch {
      res = null;
    }
  }
  if (!res || (res.status !== 304 && !res.ok)) res = await fetch(pedido, { cache: "no-store" });
  const headers = new Headers({
    "content-type": "text/html; charset=utf-8",
    "cache-control": "no-cache",
    "x-content-type-options": "nosniff",
    "referrer-policy": "same-origin",
    "x-frame-options": "SAMEORIGIN",
    ...extra,
  });
  const etag = res.headers.get("etag");
  if (etag) headers.set("etag", etag);
  if (res.status === 304) return new Response(null, { status: 304, headers });
  if (!res.ok) return new Response("No encontrado", { status: 404 });
  return new Response(res.body, { status: 200, headers });
}
