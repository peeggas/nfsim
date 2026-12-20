"use client";
import { useActionState } from "react";
import { iniciarDemo, type EstadoDemo } from "./actions";

export function BotonDemo({ texto, secundario = false }: { texto: string; secundario?: boolean }) {
  const [estado, accion, enviando] = useActionState<EstadoDemo, FormData>(iniciarDemo, {});
  return (
    <form action={accion} className="grid gap-2">
      <button
        className={secundario ? "btn btn-outline !px-5 !py-3 !text-base" : "btn bg-white !px-6 !py-3.5 !text-base !text-primary hover:bg-white/90"}
        disabled={enviando}
      >
        {enviando ? "Preparando tu local…" : texto}
      </button>
      {estado.error ? <p role="alert" className="rounded-xl bg-alert-bg px-3 py-2 text-sm font-semibold text-alert">{estado.error}</p> : null}
    </form>
  );
}
