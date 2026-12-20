"use client";
import { useEffect, useState } from "react";
import type { CuentaCreada } from "@/app/acciones/cuentas";

/** Datos de ingreso con la clave temporal. Se muestran una sola vez. */
export function ClaveTemporal({ cuenta, onCerrar }: { cuenta: CuentaCreada; onCerrar?: () => void }) {
  const [origen, setOrigen] = useState("https://nfsim.cl");
  const [copiado, setCopiado] = useState<string | null>(null);
  useEffect(() => setOrigen(window.location.origin), []);

  const mensaje = [
    `Hola ${cuenta.nombre.split(" ")[0]}, ${cuenta.nueva ? "tu cuenta de NFSim está lista" : "esta es tu nueva clave temporal de NFSim"}.`,
    `Entra en ${origen}/ingresar con:`,
    `RUT: ${cuenta.rut}`,
    `Correo: ${cuenta.correo}`,
    `Clave temporal: ${cuenta.clave}`,
    `Al entrar vas a crear tu propia contraseña.`,
  ].join("\n");

  async function copiar(texto: string, que: string) {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(que);
      setTimeout(() => setCopiado(null), 2000);
    } catch {
      setCopiado("error");
    }
  }

  return (
    <div role="status" className="rounded-2xl border-2 border-ready/40 bg-ready-bg p-4 text-ink">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="font-bold text-ready">
          {cuenta.nueva ? `Cuenta creada para ${cuenta.nombre}` : `Nueva clave temporal para ${cuenta.nombre}`}
        </p>
        {onCerrar ? <button type="button" onClick={onCerrar} className="text-sm font-semibold text-muted hover:text-ink">Cerrar</button> : null}
      </div>
      <dl className="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">
        <dt className="text-muted">RUT</dt><dd className="font-semibold">{cuenta.rut}</dd>
        <dt className="text-muted">Correo</dt><dd className="break-all font-semibold">{cuenta.correo}</dd>
        <dt className="text-muted">Clave temporal</dt>
        <dd className="flex flex-wrap items-center gap-2">
          <code className="rounded-lg bg-card px-2 py-1 font-mono text-base font-bold tracking-wide" data-clave>{cuenta.clave}</code>
          <button type="button" onClick={() => copiar(cuenta.clave, "clave")} className="text-sm font-semibold text-primary hover:underline">
            {copiado === "clave" ? "Copiada" : "Copiar"}
          </button>
        </dd>
      </dl>
      <p className="mt-3 text-sm text-muted">
        Esta clave se muestra solo esta vez. Al entrar, {cuenta.nombre.split(" ")[0]} tendrá que crear su propia contraseña.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={() => copiar(mensaje, "mensaje")} className="btn btn-outline">
          {copiado === "mensaje" ? "Mensaje copiado" : "Copiar mensaje para enviar"}
        </button>
        <a href={`https://wa.me/?text=${encodeURIComponent(mensaje)}`} target="_blank" rel="noopener" className="btn btn-outline">
          Enviar por WhatsApp
        </a>
      </div>
      {copiado === "error" ? <p className="mt-2 text-sm text-alert">No se pudo copiar. Selecciona la clave y cópiala a mano.</p> : null}
    </div>
  );
}
