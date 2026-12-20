import { paginaEstatica } from "@/lib/estatico";

/** Portada de nfsim.cl. */
export const GET = (req: Request) => paginaEstatica(req, "/portada.html");
