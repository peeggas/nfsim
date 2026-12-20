import Link from "next/link";
import { getSesion } from "@/lib/auth/servidor";
import { repo } from "@/lib/data/repo";
import { BotonDemo } from "./BotonDemo";

export const metadata = { title: "Panel demo en vivo" };
export const dynamic = "force-dynamic";

const PASOS = [
  { titulo: "Abres el panel", texto: "Te armamos un local de ejemplo con su carta, mesas y algunas ventas del día." },
  { titulo: "Escaneas el QR", texto: "Con tu celular, como lo haría un cliente sentado en la mesa 4." },
  { titulo: "Pides y miras", texto: "Tu pedido, el llamado al mesero y la cuenta llegan al dashboard, a la cocina y al mesero." },
];

export default async function DemoPanelPage() {
  const sesion = await getSesion();
  const local = sesion?.demo ? await repo.obtenerLocal(sesion.locales[0]) : null;
  const vigente = local?.es_demo && local.demo_expira && local.demo_expira > new Date().toISOString();

  return (
    <div className="min-h-dvh bg-primary text-white">
      <div className="mx-auto flex min-h-dvh max-w-6xl flex-col px-5 py-6 sm:px-8">
        <header className="flex items-center justify-between gap-4">
          <Link href="/" className="font-display text-2xl font-extrabold tracking-tight">NF<span className="text-[#bcd6f2]">Sim</span></Link>
          <nav className="flex items-center gap-4 text-sm font-semibold">
            <Link href="/demo" className="text-white/80 hover:text-white">Menú demo</Link>
            <Link href="/ingresar" className="rounded-full border border-white/40 px-4 py-2 hover:bg-white/10">Ingresar</Link>
          </nav>
        </header>

        <main className="my-auto grid gap-12 py-12 lg:grid-cols-[1.1fr_1fr] lg:items-center">
          <div>
            <p className="font-semibold text-white/75">Demo en vivo</p>
            <h1 className="mt-3 text-5xl font-bold leading-[1.02] sm:text-6xl">Pide desde tu celular y míralo llegar a la cocina.</h1>
            <p className="mt-5 max-w-xl text-lg text-white/80">
              Es el mismo panel que usan los locales con NFSim. Tu demo es privada, no necesitas cuenta y se borra sola en 24 horas.
            </p>
            <div className="mt-8 flex flex-wrap items-start gap-3">
              {vigente ? (
                <>
                  <Link href={`/locales/${local!.id}`} className="btn bg-white !px-6 !py-3.5 !text-base !text-primary hover:bg-white/90">
                    Seguir con mi demo
                  </Link>
                  <BotonDemo texto="Empezar una nueva" secundario />
                </>
              ) : (
                <BotonDemo texto="Abrir el panel demo" />
              )}
            </div>
          </div>

          <ol className="grid gap-3" aria-label="Cómo funciona la demo">
            {PASOS.map((p, i) => (
              <li key={p.titulo} className="flex gap-4 rounded-2xl bg-white/10 p-5 ring-1 ring-white/15">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white font-display text-lg font-bold text-primary">{i + 1}</span>
                <span>
                  <b className="block font-display text-xl">{p.titulo}</b>
                  <span className="mt-1 block text-white/80">{p.texto}</span>
                </span>
              </li>
            ))}
          </ol>
        </main>

        <footer className="text-sm text-white/70">¿Ya eres cliente? <Link href="/ingresar" className="font-semibold text-white underline">Ingresa a tu panel</Link>.</footer>
      </div>
    </div>
  );
}
