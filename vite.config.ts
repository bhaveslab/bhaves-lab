import { fileURLToPath } from "url";
import { dirname, resolve } from "path";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { featuredRetreatEdition, retreatEditions } from "./retreat-editions";

const __dirname = dirname(fileURLToPath(import.meta.url));

const escapeHtml = (value: string) =>
  value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

const retreatEditionMarkup: Plugin = {
  name: "retreat-edition-markup",
  transformIndexHtml: {
    order: "pre",
    handler(html) {
      if (!html.includes("{{retreat.title}}")) return html;

      const edition = retreatEditions[featuredRetreatEdition];
      if (!edition) throw new Error("The featured Living Retreat edition is missing.");

      const { hero, photograph } = edition;
      const values: Record<string, string> = {
        title: `${edition.location} — ${edition.edition}`,
        location: edition.location,
        edition: edition.edition,
        description: edition.description,
        socialDescription: edition.socialDescription,
        heroDesktop: hero.desktop,
        heroMobile: hero.mobile,
        heroSocial: hero.social,
        heroAlt: hero.alt,
        heroWidth: String(hero.width),
        heroHeight: String(hero.height),
        photograph: photograph.src,
        photographAlt: photograph.alt,
        photographCaption: photograph.caption,
        photographWidth: String(photograph.width),
        photographHeight: String(photograph.height),
      };

      const reservation = edition.reservationsOpen && edition.productHandle
        ? `<a class="lab-button hero-link" href="https://shop.bhaveslab.com/products/${encodeURIComponent(edition.productHandle)}">Reserve Your Experience <span aria-hidden="true">→</span></a>`
        : '<p class="reservation-status">Reservations Opening Soon</p>';

      const credits = edition.credits.map(({ title, source, license, licenseUrl }) =>
        `<a href="${escapeHtml(source)}">${escapeHtml(title)}</a> (<a href="${escapeHtml(licenseUrl)}">${escapeHtml(license)}</a>)`,
      ).join(" · ");

      return html
        .replace("<!-- retreat-credits -->", credits ? `<p>Photography: ${credits}</p>` : "")
        .replace(/{{retreat\.(\w+)}}/g, (_, key: string) => {
          if (!(key in values)) throw new Error(`Unknown Living Retreat field: ${key}`);
          return escapeHtml(values[key]);
        })
        .replace("<!-- retreat-dates -->", edition.dates ? `<p class="edition-dates">${escapeHtml(edition.dates)}</p>` : "")
        .replace("<!-- retreat-reservation -->", reservation);
    },
  },
};

export default defineConfig({
  plugins: [react(), retreatEditionMarkup],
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
