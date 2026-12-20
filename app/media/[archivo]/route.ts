// Logos y fotos de productos guardados en Supabase: /media/<id>.webp o .png
import { rpc } from "@/lib/suite/base";

export async function GET(_req: Request, ctx: { params: Promise<{ archivo: string }> }) {
  const { archivo } = await ctx.params;
  const m = /^([A-Za-z0-9_-]{32})\.(webp|png)$/.exec(archivo);
  if (!m) return new Response("No encontrado", { status: 404 });
  try {
    const r = await rpc<{ type: string; data: string } | null>("suite_imagen", { p_id: m[1] });
    if (!r || r.type !== m[2]) return new Response("No encontrado", { status: 404 });
    const bytes = Uint8Array.from(atob(r.data.replace(/\s/g, "")), (c) => c.charCodeAt(0));
    return new Response(bytes, {
      headers: {
        "content-type": `image/${r.type}`,
        // Cada imagen nueva recibe otro nombre, así que la misma dirección nunca cambia de contenido.
        "cache-control": "public, max-age=31536000, immutable",
        "content-security-policy": "default-src 'none'",
        "x-content-type-options": "nosniff",
      },
    });
  } catch {
    return new Response("No disponible", { status: 503 });
  }
}
