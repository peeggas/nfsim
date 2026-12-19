"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

type Enlace = { href: string; titulo: string; externo?: boolean };

export function NavLocal({ enlaces }: { enlaces: Enlace[] }) {
  const ruta = usePathname();
  // El enlace activo es el más largo que coincide con la ruta (/menu no se marca en /menu/pedidos).
  const activo = enlaces
    .filter((e) => ruta === e.href || ruta.startsWith(e.href + "/"))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
  return (
    <nav aria-label="Secciones del local" className="border-b border-line bg-card">
      <ul className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 sm:px-6 [scrollbar-width:none]">
        {enlaces.map((e) => {
          const on = e.href === activo;
          const clase = `block whitespace-nowrap border-b-2 px-3 py-3 text-sm font-semibold transition-colors ${
            on ? "border-primary text-primary" : "border-transparent text-muted hover:text-ink"
          }`;
          return (
            <li key={e.href}>
              {e.externo ? (
                // Páginas HTML estáticas (NFSim Pro, carta): navegación completa, no del router.
                <a href={e.href} className={clase}>{e.titulo} ↗</a>
              ) : (
                <Link href={e.href} className={clase} aria-current={on ? "page" : undefined}>{e.titulo}</Link>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
