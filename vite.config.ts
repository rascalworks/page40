import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// In dev, /api is proxied to `wrangler dev`. The target comes from the environment
// (WORKER_DEV_URL); the default is the local wrangler dev port.
const workerDev = process.env.WORKER_DEV_URL ?? "http://localhost:8787";

export default defineConfig({
  plugins: [react()],
  build: { outDir: "dist", emptyOutDir: true, sourcemap: false },
  server: { proxy: { "/api": { target: workerDev, changeOrigin: true } } },
});
