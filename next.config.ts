import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // No generar AGENTS.md en `next dev`: las reglas del proyecto viven en CLAUDE.md.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  cacheComponents: true,
  partialPrefetching: true,
  // La entrada de la app es la lista de formularios. Se redirige aquí (antes
  // del proxy) en vez de con una página que solo hace redirect().
  async redirects() {
    return [{ source: "/", destination: "/formularios", permanent: false }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
