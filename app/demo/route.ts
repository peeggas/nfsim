import { paginaEstatica } from "@/lib/estatico";

/** Demo completa: conexión NFC, carta de Café Meridiano y cocina de la visita. */
export const GET = (req: Request) => paginaEstatica(req, "/demo.html");
