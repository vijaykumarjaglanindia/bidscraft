import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Minimal typing so vite.config.ts type-checks without @types/node.
declare const process: { env: Record<string, string | undefined> };

// https://vite.dev/config/
// BASE lets the dashboard be served under a sub-path (e.g. /app) behind the
// marketing site. Override at build time: `BASE=/app/ npm run build`.
export default defineConfig({
  base: process.env.BASE || "/",
  plugins: [react()],
  server: {
    port: 5173,
  },
});
