import { fileURLToPath } from "url";
import { dirname, resolve } from "path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const __dirname = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react()],
  server: { allowedHosts: ["terminal.local"] },
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, "index.html"),
        meridian: resolve(__dirname, "meridian.html"),
        livingRetreat: resolve(__dirname, "the-living-retreat.html"),
        firstObservation: resolve(__dirname, "first-observation.html"),
      },
    },
  },
});
