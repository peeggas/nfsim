import { NextResponse } from "next/server";
import { ErrorDatos } from "@/lib/data/store";

export const ok = (data: unknown, status = 200) =>
  NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });

export const error = (mensaje: string, status = 400) => ok({ error: mensaje }, status);

/** Ejecuta un handler y convierte los errores de datos en respuestas JSON. */
export async function manejar(fn: () => Promise<Response>): Promise<Response> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof ErrorDatos) return error(e.message, e.status);
    if (e instanceof SyntaxError) return error("El cuerpo no es JSON válido.");
    console.error(e);
    return error("Error interno.", 500);
  }
}

export async function leerJSON<T>(req: Request, maxBytes = 16_000): Promise<T> {
  const texto = await req.text();
  if (texto.length > maxBytes) throw new ErrorDatos("El cuerpo es demasiado grande.", 413);
  return JSON.parse(texto) as T;
}
