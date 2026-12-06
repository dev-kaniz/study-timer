import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import { fileURLToPath } from "node:url";
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.svg", "push-sw.js"],
      manifest: {
        name: "FocusFlow Ultra",
        short_name: "FocusFlow",
        description: "বাংলা ফোকাস টাইমার ও স্টাডি ওয়ার্কস্পেস",
        lang: "bn",
        start_url: "/",
        display: "standalone",
        background_color: "#090b16",
        theme_color: "#090b16",
        icons: [{ src: "/favicon.svg", sizes: "any", type: "image/svg+xml", purpose: "any maskable" }],
        shortcuts: [{ name: "ফোকাস টাইমার", short_name: "Timer", url: "/", icons: [{ src: "/favicon.svg", sizes: "any" }] }]
      },
      workbox: {
        importScripts: ["/push-sw.js"],
        navigateFallback: "/index.html",
        globPatterns: ["**/*.{js,css,html,svg,woff2}"],
        runtimeCaching: [
          { urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/i, handler: "StaleWhileRevalidate", options: { cacheName: "google-fonts", expiration: { maxEntries: 12, maxAgeSeconds: 2592000 } } }
        ]
      }
    })
  ],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  build: { target: "es2022", rollupOptions: { output: { manualChunks: { react: ["react","react-dom"], supabase: ["@supabase/supabase-js"], motion: ["framer-motion"] } } } }
});