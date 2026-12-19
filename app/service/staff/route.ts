// Compatibilidad con la vista "sala" original (public/static/sala.html).
// Requiere CAFE_STAFF_KEY; sin esa variable queda cerrada (la vista /mesero la reemplaza).
import { timingSafeEqual } from "node:crypto";
import { repo } from "@/lib/data/repo";
import { LOCAL_CAFETERIA } from "@/lib/cafeteria";

const fechaSqlite = (iso: string) => iso.slice(0, 19).replace("T", " ");

function claveCorrecta(clave: string) {
  const esperada = process.env.CAFE_STAFF_KEY;
  if (!esperada) return false;
  const a = Buffer.from(clave), b = Buffer.from(esperada);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(req: Request) {
  let clave = "";
  try {
    clave = String((JSON.parse((await req.text()).slice(0, 2000)) as { key?: string }).key ?? "");
  } catch {
    return Response.json({}, { status: 400 });
  }
  if (!claveCorrecta(clave)) return Response.json({}, { status: 403 });

  const [pedidos, solicitudes] = await Promise.all([
    repo.listarPedidos(LOCAL_CAFETERIA),
    repo.listarSolicitudes(LOCAL_CAFETERIA, false),
  ]);
  const filas = [
    ...pedidos.map((p) => ({ fecha: p.created_at, fila: [String(p.mesa), "pedido", JSON.stringify(p.items.map((i) => [i.plato.nombre, i.cantidad])), fechaSqlite(p.created_at)] })),
    ...solicitudes.map((s) => ({ fecha: s.created_at, fila: [String(s.mesa), s.tipo === "mesero" ? "garzon" : "cuenta", "[]", fechaSqlite(s.created_at)] })),
  ].sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 150);
  return Response.json(filas.map((f) => f.fila), { headers: { "Cache-Control": "no-store" } });
}
