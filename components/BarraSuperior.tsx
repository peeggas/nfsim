import Link from "next/link";
import type { Sesion } from "@/types";
import { ETIQUETA_ROL } from "@/lib/format";
import { esGestor } from "@/lib/auth/permisos";

export function BarraSuperior({ sesion, children }: { sesion: Sesion | null; children?: React.ReactNode }) {
  const inicio = sesion?.demo ? `/locales/${sesion.locales[0]}` : esGestor(sesion) ? "/locales" : "/";
  const cuenta = sesion && sesion.rol !== "cliente" && !sesion.demo;
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
        <Link href={inicio} className="font-display text-xl font-extrabold tracking-tight">
          NF<span className="text-primary">Sim</span>
        </Link>
        {sesion?.rol === "admin" ? (
          <nav aria-label="Administración" className="flex items-center gap-1 text-sm font-semibold">
            <Link href="/locales" className="rounded-lg px-2 py-1 text-muted hover:bg-surface hover:text-ink">Locales</Link>
            <Link href="/admin" className="rounded-lg px-2 py-1 text-muted hover:bg-surface hover:text-ink">Clientes</Link>
          </nav>
        ) : null}
        <div className="flex min-w-0 flex-1 items-center gap-2">{children}</div>
        {sesion ? (
          <div className="flex items-center gap-3 text-sm">
            <span className="hidden text-right leading-tight sm:block">
              <b className="block">{sesion.nombre}</b>
              <span className="text-xs text-muted">{sesion.demo ? "Demo en vivo" : ETIQUETA_ROL[sesion.rol]}</span>
            </span>
            {cuenta ? (
              <Link href="/ingresar/clave" className="hidden text-muted hover:text-ink md:inline">Contraseña</Link>
            ) : null}
            <a href={sesion.demo ? "/salir?a=demo" : "/salir"} className="btn btn-outline !px-3 !py-1.5">
              {sesion.demo ? "Salir de la demo" : "Salir"}
            </a>
          </div>
        ) : null}
      </div>
    </header>
  );
}
