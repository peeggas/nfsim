// Demo en vivo: cada visita recibe su propio local de ejemplo (copia de Café Meridiano, 24 horas)
// y entra al panel Pro como su dueño. El QR del panel abre la carta de ese local en el celular.
import { cookies } from "next/headers";
import { COOKIE_SESION, MAX_AGE_DEMO, codificarSesion, leerSesion, opcionesCookie } from "@/lib/auth/sesion";
import { ErrorSuite, rpc } from "@/lib/suite/base";

/** Redirección relativa: conserva el dominio con que entró la persona. */
const ir = (destino: string, status: number) => new Response(null, { status, headers: { location: destino } });

export async function GET(req: Request) {
  const url = new URL(req.url);
  const jar = await cookies();
  const actual = await leerSesion(jar.get(COOKIE_SESION)?.value);
  // Quien ya está en su demo vuelve a ella sin crear otra (salvo que pida una nueva).
  if (actual?.demo && url.searchParams.get("nueva") !== "1") {
    return ir("/panel", 303);
  }
  try {
    const id = await rpc<string>("suite_crear_demo");
    const valor = await codificarSesion(
      { rol: "dueno", usuario_id: null, nombre: "Visita de prueba", local_id: id, locales: [id], empresa_id: null, demo: true },
      MAX_AGE_DEMO,
    );
    jar.set(COOKIE_SESION, valor, opcionesCookie(req.headers.get("host"), MAX_AGE_DEMO));
    return ir("/panel", 303);
  } catch (e) {
    const msg = e instanceof ErrorSuite ? e.message : "No se pudo abrir la demo. Vuelve a intentarlo.";
    return new Response(
      `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Demo NFSim</title>` +
        `<body style="font:16px system-ui;padding:40px;max-width:520px;margin:auto"><h1>No se pudo abrir la demo</h1>` +
        `<p>${msg.replace(/[<>&]/g, "")}</p><p><a href="/demo">Volver a la demo</a></p>`,
      { status: 503, headers: { "content-type": "text/html; charset=utf-8", "x-robots-tag": "noindex" } },
    );
  }
}
