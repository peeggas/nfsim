import { paginaEstatica } from "@/lib/estatico";

export const GET = (req: Request) => paginaEstatica(req, "/landing.html");
