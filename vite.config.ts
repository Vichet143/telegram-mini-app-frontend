import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  // In dev the browser talks to this server (same origin), which forwards /api to the real backend.
  // That way the production backend's CORS settings don't matter for local development.
  const target = (env.VITE_API_URL || "http://localhost:5000").replace(/\/+$/, "");

  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: {
        "/api": {
          target,
          changeOrigin: true,
          secure: true,
          configure: (proxy) => {
            // The backend only expects browser calls from its own frontend; don't forward the localhost Origin.
            proxy.on("proxyReq", (proxyReq) => proxyReq.removeHeader("origin"));
          },
        },
      },
    },
  };
});
