import type { EstadoPedido, Rol, TipoSolicitud } from "@/types";

export const ZONA = "America/Santiago";

const clp = new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 });
export const formatoCLP = (n: number) => clp.format(n);

/** Fecha (AAAA-MM-DD) en la zona horaria de Chile. */
export const fechaLocal = (iso: string) => new Intl.DateTimeFormat("sv-SE", { timeZone: ZONA }).format(new Date(iso));

export const hora = (iso: string) =>
  new Intl.DateTimeFormat("es-CL", { timeZone: ZONA, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(iso));

/** "ahora", "8 min", "1 h 12 min". */
export function transcurrido(iso: string, ahora = Date.now()) {
  const min = Math.max(0, Math.floor((ahora - Date.parse(iso)) / 60_000));
  if (min < 1) return "ahora";
  if (min < 60) return `${min} min`;
  return `${Math.floor(min / 60)} h ${min % 60} min`;
}

/** Código corto y legible de un pedido: #1031, #C333D. */
export const codigoPedido = (id: string) => "#" + id.replace(/^[a-z]+-/i, "").replace(/[^a-z0-9]/gi, "").slice(-5).toUpperCase();

export const minutosDesde = (iso: string, ahora = Date.now()) => Math.floor((ahora - Date.parse(iso)) / 60_000);

export const ETIQUETA_ESTADO: Record<EstadoPedido, string> = {
  pendiente: "Pendiente",
  cocinando: "Cocinando",
  listo: "Listo",
  entregado: "Entregado",
};

export const ETIQUETA_ROL: Record<Rol, string> = {
  admin: "Administrador NFSim",
  dueno: "Dueño",
  cocina: "Cocina",
  mesero: "Mesero",
  cliente: "Cliente (QR)",
};

export const ETIQUETA_SOLICITUD: Record<TipoSolicitud, string> = {
  mesero: "Llama al mesero",
  cuenta: "Pide la cuenta",
};

/** "19 dic 20:15" en la hora de Chile. */
export const fechaCorta = (iso: string) =>
  new Intl.DateTimeFormat("es-CL", { timeZone: ZONA, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    .format(new Date(iso)).replace(",", "").replace(".", "");
