"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Vuelve a pedir la página al servidor cada `ms` (vistas server-rendered en vivo). */
export function AutoRefresh({ ms = 10_000 }: { ms?: number }) {
  const router = useRouter();
  useEffect(() => {
    const id = setInterval(() => !document.hidden && router.refresh(), ms);
    return () => clearInterval(id);
  }, [router, ms]);
  return null;
}
