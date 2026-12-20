import "server-only";
// Elige la base de datos en cada llamada: Supabase si están sus variables, si no el almacén
// en memoria con datos de prueba. Se decide al llamar (no al cargar el módulo) porque en
// Cloudflare las variables y secretos se leen por petición.
import { memoria, type Repositorio } from "@/lib/data/store";
import { supabaseRepo } from "@/lib/data/supabase";

export function usaSupabase() {
  return !!(process.env.SUPABASE_URL && process.env.SUPABASE_SECRET_KEY);
}

export const repo = new Proxy({} as Repositorio, {
  get(_, nombre: keyof Repositorio) {
    const r = usaSupabase() ? supabaseRepo : memoria;
    const f = r[nombre];
    return typeof f === "function" ? (f as (...a: unknown[]) => unknown).bind(r) : f;
  },
});
