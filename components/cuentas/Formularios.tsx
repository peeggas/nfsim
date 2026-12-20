"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import { crearCliente, crearCuenta, crearLocal, type EstadoAccion } from "@/app/acciones/cuentas";
import { formatoRut } from "@/lib/rut";
import { ClaveTemporal } from "./ClaveTemporal";

function Campo({ label, ayuda, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string; ayuda?: string }) {
  return (
    <label className="grid min-w-0 content-start gap-1 text-sm font-semibold" htmlFor={props.id}>
      {label}
      <input {...props} className="field" />
      {ayuda ? <span className="text-xs font-normal text-muted">{ayuda}</span> : null}
    </label>
  );
}

const rutAlSalir = (e: React.FocusEvent<HTMLInputElement>) => {
  if (e.currentTarget.value) e.currentTarget.value = formatoRut(e.currentTarget.value);
};

function Resultado({ estado }: { estado: EstadoAccion }) {
  const [visto, setVisto] = useState<number | undefined>();
  if (estado.error) return <p role="alert" className="rounded-xl bg-alert-bg px-4 py-3 text-sm font-semibold text-alert">{estado.error}</p>;
  if (estado.n === visto) return null;
  return (
    <div className="grid gap-3">
      {estado.ok ? <p role="status" className="rounded-xl bg-ready-bg px-4 py-3 text-sm font-semibold text-ready">{estado.ok}</p> : null}
      {estado.cuenta ? <ClaveTemporal cuenta={estado.cuenta} onCerrar={() => setVisto(estado.n)} /> : null}
    </div>
  );
}

/** Limpia el formulario después de guardar bien. */
function useLimpiar(estado: EstadoAccion) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (estado.n && !estado.error) ref.current?.reset();
  }, [estado.n, estado.error]);
  return ref;
}

export function FormNuevoCliente() {
  const [estado, accion, enviando] = useActionState<EstadoAccion, FormData>(crearCliente, {});
  const ref = useLimpiar(estado);
  return (
    <form ref={ref} action={accion} className="grid gap-5">
      <fieldset className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
        <legend className="mb-2 text-sm font-bold">Empresa</legend>
        <Campo id="empresa_nombre" name="empresa_nombre" label="Razón social o nombre" required placeholder="Gastronómica Los Robles SpA" />
        <Campo id="empresa_rut" name="empresa_rut" label="RUT de la empresa" required placeholder="76.123.456-7" onBlur={rutAlSalir}
          ayuda="Con este RUT entran el dueño y su equipo." />
      </fieldset>
      <fieldset className="grid grid-cols-1 gap-3 sm:grid-cols-[2fr_2fr_1fr]">
        <legend className="mb-2 text-sm font-bold">Primer local</legend>
        <Campo id="local_nombre" name="local_nombre" label="Nombre del local" required placeholder="Los Robles Providencia" />
        <Campo id="local_direccion" name="local_direccion" label="Dirección" placeholder="Av. Providencia 1234" />
        <Campo id="local_mesas" name="local_mesas" label="Mesas" type="number" min={1} max={999} defaultValue={12} required />
      </fieldset>
      <fieldset className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-3">
        <legend className="mb-2 text-sm font-bold">Dueño o encargado</legend>
        <Campo id="dueno_nombre" name="dueno_nombre" label="Nombre" required placeholder="Carolina Robles" />
        <Campo id="dueno_correo" name="dueno_correo" label="Correo" type="email" required placeholder="carolina@losrobles.cl" />
        <Campo id="dueno_rut" name="dueno_rut" label="RUT personal (opcional)" placeholder="15.482.630-0" onBlur={rutAlSalir}
          ayuda="Si lo agregas, también puede entrar con su RUT." />
      </fieldset>
      <Resultado estado={estado} />
      <div><button className="btn btn-primary" disabled={enviando}>{enviando ? "Creando…" : "Crear cliente y cuenta"}</button></div>
    </form>
  );
}

export function FormNuevoLocal({ empresaId }: { empresaId: string }) {
  const [estado, accion, enviando] = useActionState<EstadoAccion, FormData>(crearLocal, {});
  const ref = useLimpiar(estado);
  return (
    <form ref={ref} action={accion} className="grid gap-3">
      <input type="hidden" name="empresa_id" value={empresaId} />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[2fr_2fr_1fr]">
        <Campo id="nl_nombre" name="nombre" label="Nombre del local" required />
        <Campo id="nl_direccion" name="direccion" label="Dirección" />
        <Campo id="nl_mesas" name="mesas" label="Mesas" type="number" min={1} max={999} defaultValue={10} required />
      </div>
      <Resultado estado={estado} />
      <div><button className="btn btn-outline" disabled={enviando}>{enviando ? "Agregando…" : "Agregar local"}</button></div>
    </form>
  );
}

/** Cuenta de dueño (admin) o de cocina y mesero (dueño o admin). */
export function FormNuevaCuenta({ empresaId, localId }: { empresaId?: string; localId?: string }) {
  const [estado, accion, enviando] = useActionState<EstadoAccion, FormData>(crearCuenta, {});
  const ref = useLimpiar(estado);
  const equipo = !!localId;
  return (
    <form ref={ref} action={accion} className="grid gap-3">
      {empresaId ? <input type="hidden" name="empresa_id" value={empresaId} /> : null}
      {localId ? <input type="hidden" name="local_id" value={localId} /> : null}
      {!equipo ? <input type="hidden" name="rol" value="dueno" /> : null}
      <div className={`grid grid-cols-1 gap-3 ${equipo ? "sm:grid-cols-[1fr_1fr_9rem]" : "sm:grid-cols-3"}`}>
        <Campo id="nc_nombre" name="nombre" label="Nombre" required placeholder={equipo ? "Javiera Soto" : "Carolina Robles"} />
        <Campo id="nc_correo" name="correo" label="Correo" type="email" required />
        {equipo ? (
          <label className="grid content-start gap-1 text-sm font-semibold" htmlFor="nc_rol">
            Puesto
            <select id="nc_rol" name="rol" className="field" defaultValue="mesero">
              <option value="mesero">Mesero</option>
              <option value="cocina">Cocina</option>
            </select>
          </label>
        ) : (
          <Campo id="nc_rut" name="rut" label="RUT personal (opcional)" onBlur={rutAlSalir} />
        )}
      </div>
      <Resultado estado={estado} />
      <div><button className="btn btn-primary" disabled={enviando}>{enviando ? "Creando…" : "Crear cuenta"}</button></div>
    </form>
  );
}
