import { paginaEstatica } from "@/lib/estatico";

export const GET = (req: Request) => paginaEstatica(req, "/static/pro.html");
