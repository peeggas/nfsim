import "server-only";
// Llamadas a las funciones de la Suite en Supabase (db/suite-funciones.sql), con la clave secreta.
// RLS bloquea las tablas y estas funciones no están disponibles para anon ni authenticated.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export class ErrorSuite extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

let cliente: SupabaseClient | null = null;
function sb(): SupabaseClient {
  const url = process.env.SUPABASE_URL, clave = process.env.SUPABASE_SECRET_KEY;
  if (!url || !clave) throw new ErrorSuite("El servicio no está disponible en este momento.", 503);
  cliente ??= createClient(url, clave, { auth: { persistSession: false, autoRefreshToken: false } });
  return cliente;
}

/** Ejecuta una función de la base. Los errores PT4xx traen el mensaje para la persona. */
export async function rpc<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await sb().rpc(fn, args);
  if (!error) return data as T;
  const m = /^PT(\d{3})$/.exec(error.code ?? "");
  if (m) throw new ErrorSuite(error.message, Number(m[1]));
  if (error.code === "23505") throw new ErrorSuite("Ese dato ya existe.", 409);
  console.error("Supabase", fn, error.code, error.message);
  throw new ErrorSuite("No se pudo procesar la solicitud. Vuelve a intentarlo.", 500);
}
