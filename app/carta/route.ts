import { paginaEstatica } from "@/lib/estatico";

/** Carta de un local para la mesa: /carta?local=<id>&mesa=07 (enlace de la tarjeta NFC o el QR). */
/** Redirección relativa: conserva el dominio con que entró la persona. */
const ir = (destino: string, status: number) => new Response(null, { status, headers: { location: destino } });

export function GET(req: Request) {
  const url = new URL(req.url);
  if (!url.searchParams.get("local")) return ir("/demo#carta", 302);
  return paginaEstatica(req, "/demo.html", { "x-robots-tag": "noindex" });
}
