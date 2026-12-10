import type { NextConfig } from "next";

/* Проксирование ядра SEC (orchestrator/web.py): перечисленные пути уходят напрямую
   во Flask по SEC_API_URL. Роуты, которым нужны постобработка или стриминг
   (/api/config, /api/events, /api/run, /api/stop, /api/ollama/* и явные прокси
   состояния/логов с 502 JSON при недоступности ядра), реализованы как
   route-handlers — они перехватывают запросы раньше afterFiles-rewrites. */
const CORE_PATHS = [
  "/api/state",
  "/api/logs",
  "/api/logs/file",
  "/api/diagnostics",
  "/api/run",
  "/api/stop",
  "/api/ollama/models",
  "/api/ollama/pull",
] as const;

const nextConfig: NextConfig = {
  async rewrites() {
    const coreBase = process.env.SEC_API_URL ?? "http://127.0.0.1:8765";
    return CORE_PATHS.map((source) => ({ source, destination: `${coreBase}${source}` }));
  },
  // Cache Components / Partial Prefetching отключены: экспериментальные
  // режимы ломают гидрацию и prerender динамических страниц демо.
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
