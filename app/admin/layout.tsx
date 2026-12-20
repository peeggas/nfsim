import { redirect } from "next/navigation";
import { requerirSesion } from "@/lib/auth/servidor";
import { inicioDe } from "@/lib/auth/permisos";
import { BarraSuperior } from "@/components/BarraSuperior";

// Administración de NFSim: solo la cuenta de administrador.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const sesion = await requerirSesion();
  if (sesion.rol !== "admin") redirect(inicioDe(sesion));
  return (
    <>
      <BarraSuperior sesion={sesion} />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{children}</main>
    </>
  );
}
