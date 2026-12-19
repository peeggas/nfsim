import "server-only";
// Elige la base de datos: Supabase si están sus variables, si no el almacén en memoria con datos de prueba.
import { memoria, type Repositorio } from "@/lib/data/store";
import { supabaseRepo } from "@/lib/data/supabase";

export const usaSupabase = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SECRET_KEY);

export const repo: Repositorio = usaSupabase ? supabaseRepo : memoria;
