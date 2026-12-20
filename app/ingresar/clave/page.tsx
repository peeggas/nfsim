import Link from "next/link";
import { redirect } from "next/navigation";
import { getSesion } from "@/lib/auth/servidor";
import { inicioDe } from "@/lib/auth/permisos";
import { FormClave } from "./FormClave";

export const metadata = { title: "Tu contraseña" };
export const dynamic = "force-dynamic";

export default async function ClavePage() {
  const sesion = await getSesion();
  if (!sesion || sesion.rol === "cliente" || sesion.demo) redirect("/ingresar?motivo=sesion");
  const temporal = !!sesion.cambiarClave;
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 py-6">
      <header className="flex items-center justify-between">
        <span className="font-display text-2xl font-extrabold tracking-tight">NF<span className="text-sky">Sim</span></span>
        {temporal ? <a href="/salir" className="text-sm font-semibold text-muted hover:text-ink">Salir</a>
          : <Link href={inicioDe(sesion)} className="text-sm font-semibold text-muted hover:text-ink">Volver al panel</Link>}
      </header>
      <div className="my-auto py-10">
        <h1 className="text-4xl font-bold leading-tight">{temporal ? `Hola, ${sesion.nombre.split(" ")[0]}` : "Cambiar contraseña"}</h1>
        <p className="mt-3 text-muted">
          {temporal
            ? "Entraste con una clave temporal. Crea tu propia contraseña para seguir: solo tú la vas a conocer."
            : "Al guardarla, se cierra la sesión en los otros equipos donde hayas entrado."}
        </p>
        <div className="mt-8"><FormClave temporal={temporal} /></div>
      </div>
    </main>
  );
}
