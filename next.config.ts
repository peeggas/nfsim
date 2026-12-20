import type { NextConfig } from "next";

// Las pantallas son las de la Suite (suite/src), compiladas a /public y entregadas con URLs limpias
// desde rutas en app/ (ver lib/estatico.ts). Las direcciones antiguas llevan a su equivalente.
const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: "/index.html", destination: "/", permanent: true },
      { source: "/login", destination: "/ingresar", permanent: true },
      { source: "/logout", destination: "/salir", permanent: false },
      { source: "/ingresar/:path+", destination: "/ingresar", permanent: false },
      { source: "/ingresar.html", destination: "/ingresar", permanent: true },
      { source: "/NFSim-Pro.html", destination: "/panel", permanent: true },
      { source: "/carta-cafeteria.html", destination: "/carta", permanent: true },
      { source: "/locales/:path*", destination: "/ingresar", permanent: false },
      { source: "/admin/:path*", destination: "/ingresar", permanent: false },
    ];
  },
};

export default nextConfig;

// Permite usar los bindings de Cloudflare durante `next dev`.
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
initOpenNextCloudflareForDev();
