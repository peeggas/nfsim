import Link from "next/link";
import { repo } from "@/lib/data/repo";
import { ETIQUETA_ROL } from "@/lib/format";
import { entrar } from "./actions";

export const metadata = { title: "Ingresar" };
export const dynamic = "force-dynamic";

const ERRORES: Record<string, string> = {
  mesa: "Revisa el número de mesa: tiene que existir en ese local.",
  usuario: "Esa cuenta no existe.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next = "", error } = await searchParams;
  const [locales, usuarios] = await Promise.all([repo.listarLocales(), repo.listarUsuarios()]);
  const nombreLocal = (id: string | null) => (id ? locales.find((l) => l.id === id)?.nombre : "Todos los locales");

  return (
    <main className="mx-auto grid min-h-dvh max-w-5xl content-center gap-10 px-4 py-12 sm:px-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link href="/" className="font-display text-2xl font-extrabold tracking-tight">
            NF<span className="text-primary">Sim</span>
          </Link>
          <h1 className="mt-6 text-4xl font-bold sm:text-5xl">Ingresar</h1>
          <p className="mt-2 max-w-xl text-muted">
            Cuentas de prueba: cada una abre la plataforma con los permisos de su rol.
          </p>
        </div>
        <Link href="/" className="btn btn-ghost">Volver a la página</Link>
      </header>

      {error && ERRORES[error] ? (
        <p role="alert" className="rounded-xl bg-alert-bg px-4 py-3 text-sm font-semibold text-alert">{ERRORES[error]}</p>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.4fr_1fr]">
        <form action={entrar} className="panel">
          <input type="hidden" name="next" value={next} />
          <h2 className="text-xl font-bold">Equipo del local</h2>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {usuarios.map((u) => (
              <li key={u.id}>
                <button
                  name="usuario"
                  value={u.id}
                  className="flex w-full flex-col items-start rounded-xl border border-line px-4 py-3 text-left transition-colors hover:border-primary hover:bg-primary-soft"
                >
                  <span className="font-semibold">{u.nombre}</span>
                  <span className="text-sm text-muted">{ETIQUETA_ROL[u.rol]} · {nombreLocal(u.local_id)}</span>
                </button>
              </li>
            ))}
          </ul>
        </form>

        <form action={entrar} className="panel flex flex-col gap-4">
          <input type="hidden" name="usuario" value="cliente" />
          <input type="hidden" name="next" value={next} />
          <div>
            <h2 className="text-xl font-bold">Cliente en una mesa</h2>
            <p className="mt-1 text-sm text-muted">
              Es lo que pasa al tocar la tarjeta NFC o escanear el QR: también puedes abrir
              <code className="mx-1 rounded bg-surface px-1">/locales/casa-oliva/menu?mesa=4</code>.
            </p>
          </div>
          <label className="grid gap-1 text-sm font-semibold">
            Local
            <select name="local" className="field" defaultValue={locales[0]?.id}>
              {locales.map((l) => <option key={l.id} value={l.id}>{l.nombre}</option>)}
            </select>
          </label>
          <label className="grid gap-1 text-sm font-semibold">
            Mesa
            <input name="mesa" type="number" min={1} max={999} defaultValue={4} required className="field" />
          </label>
          <button className="btn btn-primary mt-auto">Abrir la carta</button>
        </form>
      </div>
    </main>
  );
}
