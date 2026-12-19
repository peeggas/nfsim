import Link from "next/link";
import type { Sesion } from "@/types";
import { ETIQUETA_ROL } from "@/lib/format";

export function BarraSuperior({ sesion, children }: { sesion: Sesion | null; children?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
        <Link href={sesion?.rol === "admin" ? "/locales" : "/"} className="font-display text-xl font-extrabold tracking-tight">
          NF<span className="text-primary">Sim</span>
        </Link>
        <div className="flex min-w-0 flex-1 items-center gap-2">{children}</div>
        {sesion ? (
          <div className="flex items-center gap-3 text-sm">
            <span className="hidden text-right leading-tight sm:block">
              <b className="block">{sesion.nombre}</b>
              <span className="text-xs text-muted">{ETIQUETA_ROL[sesion.rol]}</span>
            </span>
            <a href="/logout" className="btn btn-outline !px-3 !py-1.5">Salir</a>
          </div>
        ) : null}
      </div>
    </header>
  );
}
