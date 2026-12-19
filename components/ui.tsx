import type { EstadoPedido, EstadoMesa, EstadoLocal } from "@/types";
import { ETIQUETA_ESTADO } from "@/lib/format";

const TONO = {
  pendiente: "bg-pend-bg text-pend",
  cocinando: "bg-cook-bg text-cook",
  listo: "bg-ready-bg text-ready",
  entregado: "bg-surface text-muted",
  alerta: "bg-alert-bg text-alert",
  neutro: "bg-surface text-muted",
  azul: "bg-primary-soft text-primary",
} as const;

export function Badge({ tono = "neutro", children }: { tono?: keyof typeof TONO; children: React.ReactNode }) {
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONO[tono]}`}>{children}</span>;
}

export function EstadoBadge({ estado }: { estado: EstadoPedido }) {
  return <Badge tono={estado}>{ETIQUETA_ESTADO[estado]}</Badge>;
}

export function LocalBadge({ estado }: { estado: EstadoLocal }) {
  const t = { abierto: ["listo", "Abierto"], pausado: ["pendiente", "Pausado"], cerrado: ["neutro", "Cerrado"] } as const;
  return <Badge tono={t[estado][0]}>{t[estado][1]}</Badge>;
}

export const MESA_ESTILO: Record<EstadoMesa, string> = {
  libre: "border-line bg-card text-muted",
  ocupada: "border-cook/30 bg-cook-bg text-cook",
  atencion: "border-alert/40 bg-alert-bg text-alert",
};

export function Stat({ label, valor, detalle }: { label: string; valor: React.ReactNode; detalle?: React.ReactNode }) {
  return (
    <div className="panel flex flex-col gap-1">
      <span className="label">{label}</span>
      <strong className="num font-display text-3xl font-bold leading-tight">{valor}</strong>
      {detalle ? <span className="text-sm text-muted">{detalle}</span> : null}
    </div>
  );
}

export function Vacio({ titulo, texto }: { titulo: string; texto?: string }) {
  return (
    <div className="rounded-xl border border-dashed border-line px-4 py-8 text-center">
      <p className="font-semibold">{titulo}</p>
      {texto ? <p className="mt-1 text-sm text-muted">{texto}</p> : null}
    </div>
  );
}

export function Encabezado({ titulo, texto, acciones }: { titulo: string; texto?: string; acciones?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-3xl font-bold sm:text-4xl">{titulo}</h1>
        {texto ? <p className="mt-1 max-w-2xl text-muted">{texto}</p> : null}
      </div>
      {acciones ? <div className="flex flex-wrap gap-2">{acciones}</div> : null}
    </div>
  );
}

export function Estrellas({ valor, tam = "text-base" }: { valor: number; tam?: string }) {
  const r = Math.round(valor);
  return (
    <span className={`${tam} tracking-[0.12em]`} aria-label={`${valor.toFixed(1)} de 5 estrellas`}>
      <span className="text-[#e3a008]">{"★".repeat(r)}</span>
      <span className="text-line">{"★".repeat(5 - r)}</span>
    </span>
  );
}
