import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      // Matches the "@/*" -> "./src/*" mapping in jsconfig.json. The old
      // The previous build tooling used to provide this alias; now that it's
      // gone, Vite needs it configured explicitly or every "@/..." import breaks.
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    // Forward API calls to the self-hosted Express server (see /server)
    // during local development, so the frontend can just call `/api/...`.
    proxy: {
      "/api": {
        target: process.env.VITE_API_PROXY_TARGET || "http://127.0.0.1:3001",
        changeOrigin: true,
      },
      "/uploads": {
        target: process.env.VITE_API_PROXY_TARGET || "http://127.0.0.1:3001",
        changeOrigin: true,
      },
    },
  },
});
