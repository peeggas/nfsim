import Link from "next/link";
import { getSesion } from "@/lib/auth/servidor";
import { inicioDe } from "@/lib/auth/permisos";
import { ETIQUETA_ROL } from "@/lib/format";
import { CONTACTO } from "@/lib/contacto";
import { FormIngreso } from "./FormIngreso";

export const metadata = { title: "Ingresar al panel" };
export const dynamic = "force-dynamic";

const MOTIVOS: Record<string, string> = {
  sesion: "Tu sesión terminó o tu contraseña cambió. Ingresa de nuevo.",
  salir: "Cerraste sesión.",
};

// Tickets de ejemplo: así llegan los avisos de las mesas al panel.
const TICKETS = [
  { mesa: 4, tipo: "Pedido", detalle: "2× Churrasco italiano · 1× Limonada", tono: "bg-white text-ink" },
  { mesa: 9, tipo: "Llama al mesero", detalle: "Hace 1 min", tono: "bg-[#fde9e7] text-[#b42318]" },
  { mesa: 2, tipo: "Pide la cuenta", detalle: "Total $24.600", tono: "bg-[#fdf1df] text-[#a35a00]" },
];

export default async function IngresarPage({ searchParams }: { searchParams: Promise<{ next?: string; motivo?: string }> }) {
  const { next = "", motivo } = await searchParams;
  const sesion = await getSesion();
  const conCuenta = sesion && sesion.rol !== "cliente" && !sesion.demo && !sesion.cambiarClave;

  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
      <main className="flex flex-col px-5 py-6 sm:px-10 lg:px-16">
        <header className="flex items-center justify-between gap-4">
          <Link href="/" className="font-display text-2xl font-extrabold tracking-tight">
            NF<span className="text-sky">Sim</span>
          </Link>
          <Link href="/" className="text-sm font-semibold text-muted hover:text-ink">Volver a nfsim.cl</Link>
        </header>

        <div className="mx-auto my-auto w-full max-w-md py-10">
          <h1 className="text-4xl font-bold leading-[1.05] sm:text-5xl">Panel de tu local</h1>
          <p className="mt-3 text-muted">Pedidos, cocina, meseros y reseñas de tus mesas, en un solo lugar.</p>

          {motivo && MOTIVOS[motivo] ? (
            <p className="mt-6 rounded-xl bg-primary-soft px-4 py-3 text-sm font-semibold text-primary">{MOTIVOS[motivo]}</p>
          ) : null}

          <div className="mt-8">
            {conCuenta ? (
              <div className="panel grid gap-3">
                <p>Ya ingresaste como <b>{sesion.nombre}</b> ({ETIQUETA_ROL[sesion.rol]}).</p>
                <div className="flex flex-wrap gap-2">
                  <Link href={inicioDe(sesion)} className="btn btn-primary">Ir a mi panel</Link>
                  <a href="/salir" className="btn btn-outline">Usar otra cuenta</a>
                </div>
              </div>
            ) : (
              <FormIngreso next={next} />
            )}
          </div>

          <div className="mt-8 grid gap-2 border-t border-line pt-6 text-sm text-muted">
            <p>
              <b className="text-ink">¿No tienes cuenta?</b> NFSim crea la cuenta de tu local cuando contratas el servicio,
              y tú creas las de tu cocina y tus meseros.
            </p>
            <p>
              <b className="text-ink">¿Olvidaste tu contraseña?</b> Pide una nueva por WhatsApp al{" "}
              <a href={CONTACTO.whatsappUrl} target="_blank" rel="noopener" className="whitespace-nowrap font-semibold text-primary hover:underline">{CONTACTO.whatsapp}</a>{" "}
              o a <a href={`mailto:${CONTACTO.correo}`} className="font-semibold text-primary hover:underline">{CONTACTO.correo}</a>.
            </p>
          </div>
        </div>
      </main>

      <aside className="relative overflow-hidden bg-primary px-5 py-10 text-white sm:px-10 lg:flex lg:flex-col lg:justify-center lg:px-14">
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 size-80 rounded-full border-[28px] border-white/8" />
        <div aria-hidden className="pointer-events-none absolute -right-8 -top-8 size-44 rounded-full border-[20px] border-white/10" />
        <div className="relative mx-auto w-full max-w-md">
          <p className="text-sm font-semibold text-white/75">Así llegan las mesas a tu panel</p>
          <ol className="mt-4 grid gap-3" aria-label="Ejemplo de avisos de mesas">
            {TICKETS.map((t, i) => (
              <li
                key={t.mesa}
                className={`flex items-center gap-4 rounded-2xl px-4 py-3 shadow-[0_10px_30px_-12px_rgba(0,0,0,.45)] ${t.tono}`}
                style={{ marginLeft: `${i * 18}px` }}
              >
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-ink/90 font-display text-lg font-bold text-white">{t.mesa}</span>
                <span className="min-w-0">
                  <b className="block leading-tight">{t.tipo}</b>
                  <span className="block truncate text-sm opacity-80">{t.detalle}</span>
                </span>
              </li>
            ))}
          </ol>
          <h2 className="mt-10 text-3xl font-bold leading-tight">¿Aún no eres cliente?</h2>
          <p className="mt-2 text-white/80">
            Abre el panel demo, escanea el QR con tu celular y mira cómo tu pedido llega a la cocina en segundos.
          </p>
          <Link href="/demo/panel" className="btn mt-5 bg-white !px-5 !py-3 !text-base !text-primary hover:bg-white/90">
            Abrir el panel demo
          </Link>
        </div>
      </aside>
    </div>
  );
}
