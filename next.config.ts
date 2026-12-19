import type { NextConfig } from "next";

// Las páginas HTML que ya existían (landing, demo, NFSim Pro y la carta de Café Meridiano)
// viven en /public y se entregan con URLs limpias desde rutas en app/ (ver lib/estatico.ts).
const nextConfig: NextConfig = {
  async redirects() {
    return [{ source: "/index.html", destination: "/", permanent: true }];
  },
};

export default nextConfig;

// Permite usar los bindings de Cloudflare durante `next dev`.
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
initOpenNextCloudflareForDev();
