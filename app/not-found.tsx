import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto grid min-h-[60dvh] max-w-md content-center gap-3 px-4 text-center">
      <h1 className="text-3xl font-bold">No encontramos esta página</h1>
      <p className="text-muted">Revisa la dirección o vuelve al inicio.</p>
      <div className="flex justify-center gap-2"><Link href="/" className="btn btn-outline">Inicio</Link><Link href="/ingresar" className="btn btn-primary">Ingresar</Link></div>
    </main>
  );
}
