import type { NextConfig } from "next";

// Las páginas HTML que ya existían (landing, demo, NFSim Pro y la carta de Café Meridiano)
// se sirven tal cual desde /public, con URLs limpias en el mismo dominio.
const nextConfig: NextConfig = {
  async rewrites() {
    return {
      beforeFiles: [
        { source: "/", destination: "/landing.html" },
        { source: "/demo", destination: "/demo.html" },
        { source: "/locales/:localId/pro", destination: "/static/pro.html" },
        { source: "/locales/cafe-meridiano/carta", destination: "/static/cafeteria.html" },
        { source: "/locales/cafe-meridiano/sala", destination: "/static/sala.html" },
      ],
    };
  },
  async redirects() {
    return [
      { source: "/index.html", destination: "/", permanent: true },
      { source: "/demo.html", destination: "/demo", permanent: true },
    ];
  },
};

export default nextConfig;
