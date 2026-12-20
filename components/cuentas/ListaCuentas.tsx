"use client";
import { useActionState } from "react";
import { cambiarActivo, nuevaClave, type EstadoAccion } from "@/app/acciones/cuentas";
import { ETIQUETA_ROL, fechaCorta } from "@/lib/format";
import { Badge, Vacio } from "@/components/ui";
import type { Usuario } from "@/types";
import { ClaveTemporal } from "./ClaveTemporal";

function Fila({ u, propia }: { u: Usuario; propia: boolean }) {
  const [clave, pedirClave, pidiendo] = useActionState<EstadoAccion, FormData>(nuevaClave, {});
  const [activo, cambiar, cambiando] = useActionState<EstadoAccion, FormData>(cambiarActivo, {});
  const error = clave.error || activo.error;
  return (
    <li className="grid min-w-0 grid-cols-1 gap-3 py-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="min-w-0 flex-1 basis-56">
          <p className="flex flex-wrap items-center gap-2 font-semibold">
            {u.nombre}
            <Badge tono={u.rol === "cocina" ? "cocinando" : u.rol === "dueno" ? "azul" : "neutro"}>{ETIQUETA_ROL[u.rol]}</Badge>
            {u.activo === false ? <Badge tono="alerta">Desactivada</Badge> : u.debe_cambiar_clave ? <Badge tono="pendiente">Clave temporal</Badge> : null}
          </p>
          <p className="truncate text-sm text-muted">
            {u.correo ?? "Sin correo"} · {u.ultimo_acceso ? `Último ingreso ${fechaCorta(u.ultimo_acceso)}` : "Aún no ingresa"}
          </p>
        </div>
        {!propia ? (
          <div className="flex flex-wrap gap-2">
            <form action={pedirClave}>
              <input type="hidden" name="usuario_id" value={u.id} />
              <button className="btn btn-outline !py-1.5" disabled={pidiendo || u.activo === false}>Nueva clave temporal</button>
            </form>
            <form action={cambiar}>
              <input type="hidden" name="usuario_id" value={u.id} />
              <input type="hidden" name="activo" value={u.activo === false ? "1" : "0"} />
              <button className="btn btn-ghost !py-1.5" disabled={cambiando}>{u.activo === false ? "Activar" : "Desactivar"}</button>
            </form>
          </div>
        ) : <span className="text-sm text-muted">Tu cuenta</span>}
      </div>
      {error ? <p role="alert" className="text-sm font-semibold text-alert">{error}</p> : null}
      {activo.ok ? <p role="status" className="text-sm font-semibold text-ready">{activo.ok}</p> : null}
      {clave.cuenta ? <ClaveTemporal cuenta={clave.cuenta} /> : null}
    </li>
  );
}

export function ListaCuentas({ usuarios, propioId, vacio }: { usuarios: Usuario[]; propioId?: string | null; vacio: string }) {
  if (!usuarios.length) return <Vacio titulo={vacio} />;
  return (
    <ul className="divide-y divide-line">
      {usuarios.map((u) => <Fila key={u.id} u={u} propia={u.id === propioId} />)}
    </ul>
  );
}
