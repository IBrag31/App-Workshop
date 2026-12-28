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
        globIgnores: ["vision/**"],
        clientsClaim: true,
        runtimeCaching: [
          {
            urlPattern: ({ url, sameOrigin }) =>
              sameOrigin &&
              url.pathname.startsWith("/App-Workshop/vision/v7-1/") &&
              !url.search,
            handler: "CacheFirst",
            options: { cacheName: "workshop-vision-v7-1" },
          },
        ],
        globPatterns: ["**/*.{html,js,css,png,svg}"],
      },
    }),
  ],
});
