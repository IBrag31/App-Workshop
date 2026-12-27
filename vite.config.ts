import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
export default defineConfig({
  base: "./",
  plugins: [
    VitePWA({
      manifest: {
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
      workbox: { globPatterns: ["**/*.{html,js,css,png,svg,webmanifest}"] },
    }),
  ],
});
