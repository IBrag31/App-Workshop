import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
const base = "/App-Workshop/";
export default defineConfig({
  base,
  plugins: [
    VitePWA({
      scope: base,
      manifest: {
        id: base,
        start_url: base,
        scope: base,
        name: "Workshop",
        short_name: "Workshop",
        lang: "fr",
        display: "standalone",
        theme_color: "#102D37",
        background_color: "#102D37",
        icons: [192, 512].map((n) => ({
          src: n + ".png",
          sizes: n + "x" + n,
          type: "image/png",
        })),
      },
      workbox: {
        cacheId: "workshop",
        globPatterns: ["**/*.{html,js,css,png,svg}"],
      },
    }),
  ],
});
