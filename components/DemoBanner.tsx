import { qrSvg } from "@/lib/qr";
import type { Local } from "@/types";

/** Aviso de la demo en vivo con el QR que abre el menú de /demo conectado a este local. */
export function DemoBanner({ local, origen }: { local: Local; origen: string }) {
  const mesa = 4;
  const url = `${origen}/demo?d=${local.id}&mesa=${mesa}`;
  const horas = local.demo_expira ? Math.max(1, Math.round((new Date(local.demo_expira).getTime() - Date.now()) / 3600_000)) : 24;
  return (
    <section aria-label="Demo en vivo" className="border-b border-primary/20 bg-primary text-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-4 sm:px-6">
        <div
          className="size-24 shrink-0 rounded-xl bg-white p-1.5 text-ink"
          dangerouslySetInnerHTML={{ __html: qrSvg(url) }}
        />
        <div className="min-w-0 flex-1 basis-64">
          <p className="font-display text-xl font-bold leading-tight">Escanea el QR con tu celular y pide como si estuvieras en la mesa {mesa}.</p>
          <p className="mt-1 text-sm text-white/80">
            Lo que pidas, el llamado al mesero y la cuenta aparecen aquí, en la cocina y en la pantalla del mesero.
            Esta demo es solo tuya y se borra en {horas} {horas === 1 ? "hora" : "horas"}.
          </p>
        </div>
        <a href={url} target="_blank" rel="noopener" className="btn shrink-0 bg-white !text-primary hover:bg-white/90">
          Abrir el menú en esta pantalla
        </a>
      </div>
    </section>
  );
}
