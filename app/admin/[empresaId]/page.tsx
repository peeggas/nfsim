import Link from "next/link";
import { notFound } from "next/navigation";
import { repo } from "@/lib/data/repo";
import { getSesion } from "@/lib/auth/servidor";
import { formatoRut } from "@/lib/rut";
import { rutaDe } from "@/lib/auth/permisos";
import { Encabezado, LocalBadge } from "@/components/ui";
import { FormNuevaCuenta, FormNuevoLocal } from "@/components/cuentas/Formularios";
import { ListaCuentas } from "@/components/cuentas/ListaCuentas";

export const dynamic = "force-dynamic";

export default async function ClientePage({ params }: { params: Promise<{ empresaId: string }> }) {
  const { empresaId } = await params;
  const [empresa, locales, duenos, sesion] = await Promise.all([
    repo.obtenerEmpresa(empresaId), repo.listarLocales({ empresaId }), repo.listarUsuarios({ empresaId }), getSesion(),
  ]);
  if (!empresa) notFound();
  const equipos = await Promise.all(locales.map((l) => repo.listarUsuarios({ localId: l.id })));

  return (
    <>
      <Link href="/admin" className="text-sm font-semibold text-muted hover:text-ink">Clientes /</Link>
      <Encabezado titulo={empresa.nombre} texto={`RUT ${formatoRut(empresa.rut)}. El dueño y su equipo entran con este RUT, su correo y su contraseña.`} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="panel min-w-0" aria-labelledby="t-locales">
          <h2 id="t-locales" className="text-xl font-bold">Locales</h2>
          <ul className="mt-3 divide-y divide-line">
            {locales.map((l, i) => (
              <li key={l.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 font-semibold">{l.nombre} <LocalBadge estado={l.estado} /></p>
                  <p className="text-sm text-muted">{l.direccion || "Sin dirección"} · {l.mesas} mesas · {equipos[i].length} cuentas del equipo</p>
                </div>
                <div className="flex gap-2">
                  <Link href={rutaDe(l.id, "dashboard")} className="btn btn-outline !py-1.5">Dashboard</Link>
                  <Link href={rutaDe(l.id, "equipo")} className="btn btn-ghost !py-1.5">Equipo</Link>
                </div>
              </li>
            ))}
            {!locales.length ? <li className="py-3 text-muted">Sin locales.</li> : null}
          </ul>
          <h3 className="mt-5 text-sm font-bold">Agregar otro local</h3>
          <div className="mt-2"><FormNuevoLocal empresaId={empresa.id} /></div>
        </section>

        <section className="panel min-w-0" aria-labelledby="t-duenos">
          <h2 id="t-duenos" className="text-xl font-bold">Cuentas de dueño</h2>
          <p className="mt-1 text-sm text-muted">Ven el dashboard de todos los locales de la empresa y crean las cuentas de su equipo.</p>
          <ListaCuentas usuarios={duenos.filter((u) => u.rol === "dueno")} propioId={sesion?.usuario_id} vacio="Esta empresa aún no tiene cuenta de dueño." />
          <h3 className="mt-5 text-sm font-bold">Agregar otra cuenta de dueño</h3>
          <div className="mt-2"><FormNuevaCuenta empresaId={empresa.id} /></div>
        </section>
      </div>
    </>
  );
}
