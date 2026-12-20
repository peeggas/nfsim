import { repo } from "@/lib/data/repo";
import { error, leerJSON, manejar, ok } from "@/lib/api";
import type { TipoSolicitud } from "@/types";

type Ctx = { params: Promise<{ localId: string }> };
type Cuerpo = {
  tipo?: string;
  mesa?: number;
  ext?: string;
  items?: { nombre?: string; precio?: number; cantidad?: number }[];
};

const MAX_PLATOS = 80;
const MAX_PEDIDOS = 150;

// POST /api/demo/:localId/evento — el menú de /demo conectado a un local de la demo en vivo.
// Sin sesión: solo acepta locales de la demo que no han vencido. Los platos que llegan desde
// la cinta o la órbita y no están en la carta se agregan con su precio.
export async function POST(req: Request, { params }: Ctx) {
  return manejar(async () => {
    const { localId } = await params;
    const local = await repo.obtenerLocal(localId);
    if (!local?.es_demo || !local.demo_expira || local.demo_expira < new Date().toISOString())
      return error("Esta demo ya no existe. Abre una nueva en nfsim.cl/demo/panel.", 404);

    const b = await leerJSON<Cuerpo>(req, 8_000);
    const mesa = Number(b.mesa);
    if (!Number.isInteger(mesa) || mesa < 1 || mesa > local.mesas) return error(`La mesa debe estar entre 1 y ${local.mesas}.`);

    if (b.tipo === "mesero" || b.tipo === "cuenta") {
      const s = await repo.crearSolicitud(localId, mesa, b.tipo as TipoSolicitud);
      return ok({ id: s.id }, 201);
    }
    if (b.tipo !== "pedido") return error("Tipo de aviso no válido.");

    const items = (b.items ?? []).filter((i) => typeof i.nombre === "string" && i.nombre.trim());
    if (!items.length) return error("El pedido no tiene platos.");
    if (items.length > 20) return error("El pedido tiene demasiados platos.");
    if ((await repo.listarPedidos(localId)).length >= MAX_PEDIDOS)
      return error("Esta demo llegó al máximo de pedidos. Abre una nueva para seguir probando.", 429);

    const platos = await repo.listarPlatos(localId);
    const lineas: { plato_id: string; cantidad: number }[] = [];
    for (const i of items) {
      const nombre = i.nombre!.trim().slice(0, 80);
      const cantidad = Math.min(20, Math.max(1, Math.round(Number(i.cantidad) || 1)));
      let plato = platos.find((p) => p.nombre.toLowerCase() === nombre.toLowerCase());
      if (!plato) {
        if (platos.length >= MAX_PLATOS) return error("La carta de esta demo está llena.", 429);
        const precio = Math.min(100_000, Math.max(0, Math.round(Number(i.precio) || 0)));
        plato = await repo.crearPlato(localId, { nombre, precio, categoria: "Desde la demo" });
        platos.push(plato);
      }
      const previa = lineas.find((l) => l.plato_id === plato!.id);
      if (previa) previa.cantidad = Math.min(50, previa.cantidad + cantidad);
      else lineas.push({ plato_id: plato.id, cantidad });
    }
    const ext = typeof b.ext === "string" && /^[\w-]{8,64}$/.test(b.ext) ? `demo:${localId}:${b.ext}` : undefined;
    const pedido = await repo.crearPedido(localId, { mesa, items: lineas }, null, ext);
    return ok({ id: pedido.id }, 201);
  });
}
