import { fileURLToPath } from "url";
import { dirname, resolve } from "path";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

const __dirname = dirname(fileURLToPath(import.meta.url));

const retreatReservations: Record<string, { productHandle: string; open: boolean }> = {
  "tulum-edition-one": {
    productHandle: "the-living-retreat-tulum-edition-one",
    open: false,
  },
};

const retreatReservationMarkup: Plugin = {
  name: "retreat-reservation-markup",
  transformIndexHtml(html) {
    return html.replace(/<!-- retreat-reservation:([a-z0-9-]+) -->/g, (_, edition: string) => {
      const reservation = retreatReservations[edition];

      if (!reservation?.open) {
        return '<p class="reservation-status">Reservations Opening Soon</p>';
      }

      const url = `https://shop.bhaveslab.com/products/${encodeURIComponent(reservation.productHandle)}`;
      return `<a class="lab-button hero-link" href="${url}">Reserve Your Experience <span aria-hidden="true">→</span></a>`;
    });
  },
};

export default defineConfig({
  plugins: [react(), retreatReservationMarkup],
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
