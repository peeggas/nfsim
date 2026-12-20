"use client";
import { useActionState } from "react";
import { cambiarClave, type EstadoForm } from "../actions";

export function FormClave({ temporal }: { temporal: boolean }) {
  const [estado, accion, enviando] = useActionState<EstadoForm, FormData>(cambiarClave, {});
  return (
    <form action={accion} className="grid gap-4">
      <label className="grid gap-1.5 text-sm font-semibold" htmlFor="actual">
        {temporal ? "Clave temporal que te dieron" : "Contraseña actual"}
        <input id="actual" name="actual" type="password" required autoComplete="current-password" className="field !py-3 !text-base" />
      </label>
      <label className="grid gap-1.5 text-sm font-semibold" htmlFor="nueva">
        Nueva contraseña
        <input id="nueva" name="nueva" type="password" required minLength={8} autoComplete="new-password" className="field !py-3 !text-base" />
        <span className="text-xs font-normal text-muted">Al menos 8 caracteres. Una frase corta es más fácil de recordar.</span>
      </label>
      <label className="grid gap-1.5 text-sm font-semibold" htmlFor="repetir">
        Repite la nueva contraseña
        <input id="repetir" name="repetir" type="password" required minLength={8} autoComplete="new-password" className="field !py-3 !text-base" />
      </label>
      {estado.error ? (
        <p role="alert" className="rounded-xl bg-alert-bg px-4 py-3 text-sm font-semibold text-alert">{estado.error}</p>
      ) : null}
      <button className="btn btn-primary mt-1 !py-3 !text-base" disabled={enviando}>
        {enviando ? "Guardando…" : "Guardar contraseña"}
      </button>
    </form>
  );
}
