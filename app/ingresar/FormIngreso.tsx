"use client";
import { useActionState, useState } from "react";
import { ingresar, type EstadoForm } from "./actions";
import { formatoRut } from "@/lib/rut";

export function FormIngreso({ next }: { next: string }) {
  const [estado, accion, enviando] = useActionState<EstadoForm, FormData>(ingresar, {});
  const [ver, setVer] = useState(false);
  return (
    <form action={accion} className="grid gap-4" noValidate>
      <input type="hidden" name="next" value={next} />
      <label className="grid gap-1.5 text-sm font-semibold" htmlFor="rut">
        RUT de la empresa o tuyo
        <input
          id="rut" name="rut" required inputMode="text" autoComplete="off" spellCheck={false}
          placeholder="76.354.771-K" defaultValue={estado.campos?.rut}
          onBlur={(e) => { if (e.currentTarget.value) e.currentTarget.value = formatoRut(e.currentTarget.value); }}
          className="field !py-3 !text-base"
        />
      </label>
      <label className="grid gap-1.5 text-sm font-semibold" htmlFor="correo">
        Correo
        <input
          id="correo" name="correo" type="email" required autoComplete="username"
          placeholder="nombre@tulocal.cl" defaultValue={estado.campos?.correo}
          className="field !py-3 !text-base"
        />
      </label>
      <div className="grid gap-1.5">
        <div className="flex items-center justify-between text-sm font-semibold">
          <label htmlFor="clave">Contraseña</label>
          <button type="button" onClick={() => setVer((v) => !v)} className="text-xs font-semibold text-primary hover:underline" aria-controls="clave">
            {ver ? "Ocultar" : "Mostrar"}
          </button>
        </div>
        <input id="clave" name="clave" type={ver ? "text" : "password"} required autoComplete="current-password" className="field !py-3 !text-base" />
      </div>
      {estado.error ? (
        <p role="alert" className="rounded-xl bg-alert-bg px-4 py-3 text-sm font-semibold text-alert">{estado.error}</p>
      ) : null}
      <button className="btn btn-primary mt-1 !py-3 !text-base" disabled={enviando}>
        {enviando ? "Revisando…" : "Ingresar"}
      </button>
    </form>
  );
}
