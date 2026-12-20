import Link from "next/link";
import { repo } from "@/lib/data/repo";
import { formatoRut } from "@/lib/rut";
import { fechaLocal } from "@/lib/format";
import { Encabezado } from "@/components/ui";
import { FormNuevoCliente } from "@/components/cuentas/Formularios";

export const metadata = { title: "Clientes" };
export const dynamic = "force-dynamic";

export default async function ClientesPage() {
  const [empresas, locales, usuarios] = await Promise.all([repo.listarEmpresas(), repo.listarLocales(), repo.listarUsuarios()]);
  return (
    <>
      <Encabezado
        titulo="Clientes"
        texto="Cada cliente es una empresa con su RUT, sus locales y las cuentas de su equipo. Tú creas la cuenta del dueño; el dueño crea las de su cocina y sus meseros."
      />

      <section className="panel" aria-labelledby="titulo-lista">
        <h2 id="titulo-lista" className="text-xl font-bold">Empresas</h2>
        {empresas.length ? (
          <div className="-mx-5 mt-3 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="text-xs text-muted">
                <tr className="border-b border-line">
                  <th className="px-5 py-2 font-semibold">Empresa</th>
                  <th className="px-3 py-2 font-semibold">RUT</th>
                  <th className="px-3 py-2 font-semibold">Locales</th>
                  <th className="px-3 py-2 font-semibold">Dueños</th>
                  <th className="px-5 py-2 font-semibold">Cliente desde</th>
                </tr>
              </thead>
              <tbody>
                {empresas.map((e) => {
                  const suyos = locales.filter((l) => l.empresa_id === e.id);
                  const duenos = usuarios.filter((u) => u.rol === "dueno" && u.empresa_id === e.id);
                  return (
                    <tr key={e.id} className="border-b border-line last:border-0">
                      <td className="px-5 py-3">
                        <Link href={`/admin/${e.id}`} className="font-semibold text-primary hover:underline">{e.nombre}</Link>
                      </td>
                      <td className="num px-3 py-3 whitespace-nowrap">{formatoRut(e.rut)}</td>
                      <td className="px-3 py-3">{suyos.map((l) => l.nombre).join(", ") || "Sin locales"}</td>
                      <td className="px-3 py-3">{duenos.map((u) => u.nombre).join(", ") || <span className="text-alert">Sin cuenta</span>}</td>
                      <td className="num px-5 py-3 whitespace-nowrap">{fechaLocal(e.created_at)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-3 text-muted">Aún no hay clientes. Crea el primero con el formulario de abajo.</p>
        )}
      </section>

      <section className="panel mt-6" aria-labelledby="titulo-nuevo">
        <h2 id="titulo-nuevo" className="text-xl font-bold">Nuevo cliente</h2>
        <p className="mt-1 text-sm text-muted">
          Se crean la empresa, su primer local y la cuenta del dueño con una clave temporal que le entregas tú.
        </p>
        <div className="mt-5"><FormNuevoCliente /></div>
      </section>
    </>
  );
}
