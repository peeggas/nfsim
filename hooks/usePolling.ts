"use client";
import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Consulta una URL cada `ms` y guarda el resultado. Pausa mientras la pestaña está oculta.
 * Con Supabase se reemplaza por una suscripción de Realtime sin cambiar las vistas.
 */
export function usePolling<T>(url: string, inicial: T, ms = 4000) {
  const [data, setData] = useState<T>(inicial);
  const [error, setError] = useState(false);
  const vivo = useRef(true);

  const recargar = useCallback(async () => {
    try {
      const r = await fetch(url, { cache: "no-store" });
      if (!r.ok) throw new Error(String(r.status));
      const json = (await r.json()) as T;
      if (vivo.current) {
        setData(json);
        setError(false);
      }
    } catch {
      if (vivo.current) setError(true);
    }
  }, [url]);

  useEffect(() => {
    vivo.current = true;
    const id = setInterval(() => {
      if (!document.hidden) void recargar();
    }, ms);
    const alVolver = () => !document.hidden && void recargar();
    document.addEventListener("visibilitychange", alVolver);
    return () => {
      vivo.current = false;
      clearInterval(id);
      document.removeEventListener("visibilitychange", alVolver);
    };
  }, [recargar, ms]);

  return { data, setData, error, recargar };
}

/**
 * Hora actual que avanza cada `ms` (para los minutos transcurridos).
 * Parte de la hora del servidor para que el HTML inicial y el del navegador coincidan.
 */
export function useReloj(ms = 30_000, inicial?: number) {
  const [ahora, setAhora] = useState(() => inicial ?? Date.now());
  useEffect(() => {
    setAhora(Date.now());
    const id = setInterval(() => setAhora(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return ahora;
}
