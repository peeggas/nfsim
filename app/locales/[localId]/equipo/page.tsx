import { notFound } from "next/navigation";
import { repo } from "@/lib/data/repo";
import { requerirSesion } from "@/lib/auth/servidor";
import { Encabezado } from "@/components/ui";
import { FormNuevaCuenta } from "@/components/cuentas/Formularios";
import { ListaCuentas } from "@/components/cuentas/ListaCuentas";

export const metadata = { title: "Equipo" };
export const dynamic = "force-dynamic";

// EQUIPO: el dueño crea y administra las cuentas de cocina y meseros de su local.
export default async function EquipoPage({ params }: { params: Promise<{ localId: string }> }) {
  const { localId } = await params;
  const [local, equipo, sesion] = await Promise.all([repo.obtenerLocal(localId), repo.listarUsuarios({ localId }), requerirSesion()]);
  if (!local) notFound();
  return (
    <>
      <Encabezado
        titulo="Equipo"
        texto={`Cuentas de cocina y meseros de ${local.nombre}. Cada persona entra con el RUT de la empresa, su correo y su contraseña, y solo ve su pantalla.`}
      />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.3fr_1fr]">
        <section className="panel min-w-0" aria-labelledby="t-equipo">
          <h2 id="t-equipo" className="text-xl font-bold">Cuentas</h2>
          <ListaCuentas usuarios={equipo} propioId={sesion.usuario_id} vacio="Aún no hay cuentas para tu equipo." />
        </section>
        <section className="panel min-w-0 self-start" aria-labelledby="t-nueva">
          <h2 id="t-nueva" className="text-xl font-bold">Nueva cuenta</h2>
          <p className="mt-1 text-sm text-muted">Le das una clave temporal y al entrar crea su propia contraseña.</p>
          <div className="mt-4"><FormNuevaCuenta localId={local.id} /></div>
        </section>
      </div>
    </>
  );
}
