// Compatibilidad con la carta de Café Meridiano (public/static/cafeteria.html),
// que envía sus avisos a POST /service, igual que el service.py original.
// Ahora los pedidos entran al mismo almacén que la cocina y el mesero.
import { repo } from "@/lib/data/repo";
import { manejar, leerJSON } from "@/lib/api";

import { LOCAL_CAFETERIA } from "@/lib/cafeteria";

type Cuerpo = { table: string; type: "pedido" | "garzon" | "cuenta"; request: string; items: [string, number][] };

const responder = (status: number, data: unknown = {}) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(req: Request) {
  return manejar(async () => {
    const b = await leerJSON<Cuerpo>(req, 12_000);
    const mesa = Number(b?.table);
    const valido =
      /^\d{1,3}$/.test(String(b?.table)) && mesa >= 1 &&
      ["pedido", "garzon", "cuenta"].includes(b?.type) &&
      typeof b?.request === "string" && b.request.length === 36 &&
      Array.isArray(b?.items) && b.items.length <= 32 && (b.type !== "pedido" || b.items.length > 0) &&
      b.items.every((x) => Array.isArray(x) && typeof x[0] === "string" && x[0].length <= 100 && Number.isInteger(x[1]) && x[1] >= 1 && x[1] <= 20);
    if (!valido) return responder(400);

    if (b.type === "pedido") {
      const platos = await repo.listarPlatos(LOCAL_CAFETERIA);
      const items = b.items.map(([nombre, cantidad]) => ({ plato_id: platos.find((p) => p.nombre === nombre)?.id ?? "", cantidad }));
      if (items.some((i) => !i.plato_id)) return responder(400);
      await repo.crearPedido(LOCAL_CAFETERIA, { mesa, items }, null, b.request);
    } else {
      await repo.crearSolicitud(LOCAL_CAFETERIA, mesa, b.type === "garzon" ? "mesero" : "cuenta");
    }
    return responder(200, { ok: true });
  });
}
