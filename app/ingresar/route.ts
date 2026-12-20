import { paginaEstatica } from "@/lib/estatico";

/** Inicio de sesión de NFSim Pro (la misma página muestra el panel una vez dentro). */
export const GET = (req: Request) => paginaEstatica(req, "/pro.html", { "x-robots-tag": "noindex" });
