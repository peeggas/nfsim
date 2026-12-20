import { paginaEstatica } from "@/lib/estatico";

/** Panel NFSim Pro. Sin sesión, la página muestra el inicio de sesión. */
export const GET = (req: Request) => paginaEstatica(req, "/pro.html", { "x-robots-tag": "noindex" });
