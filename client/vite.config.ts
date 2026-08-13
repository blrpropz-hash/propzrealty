import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  /** Propz API in dev — local/server or live API until api.propzrealty.in is ready. */
  const API_TARGET = env.VITE_DEV_API_PROXY || "http://127.0.0.1:5000";

  return {
  server: {
    host: "127.0.0.1",
    port: 8080,
    hmr: {
      overlay: false,
    },
    proxy: {
      "/api": {
        target: API_TARGET,
        changeOrigin: true,
      },
      "/uploads": {
        target: API_TARGET,
        changeOrigin: true,
      },
    },
  },
  preview: {
    host: "127.0.0.1",
    port: 4173,
    proxy: {
      "/api": {
        target: API_TARGET,
        changeOrigin: true,
      },
      "/uploads": {
        target: API_TARGET,
        changeOrigin: true,
      },
    },
  },
  plugins: [
    react(),
    mode === "development" && componentTagger(),
    // PWA off in production — stale service workers caused blank pages after partial deploys
    mode === "development" &&
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.png", "apple-touch-icon.png"],
      manifest: {
        name: "Propz Realty",
        short_name: "Propz",
        description: "Premium real estate in Bengaluru",
        start_url: "/",
        scope: "/",
        display: "standalone",
        orientation: "portrait",
        background_color: "#0b0b0b",
        theme_color: "#6E0901",
        icons: [
          {
            src: "/pwa-192x192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "/pwa-512x512.png",
            sizes: "512x512",
            type: "image/png",
          },
          {
            src: "/pwa-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any maskable",
          },
        ],
      },
      workbox: {
        // Avoid terser race failures during production SW generation on some hosts.
        mode: "development",
        // Never treat SEO endpoints as SPA navigations.
        // This prevents sitemap/robots from being served via app-shell fallback.
        navigateFallbackDenylist: [
          /^\/sitemap\.xml$/i,
          /^\/robots\.txt$/i,
          /^\/google[0-9a-z]+\.html$/i,
          /^\/api\//i,
        ],
        // Keep web behavior unchanged: always require network for pages and API.
        runtimeCaching: [
          {
            urlPattern: ({ request }) => request.mode === "navigate",
            handler: "NetworkOnly",
          },
          {
            urlPattern: ({ url }) => url.pathname.startsWith("/api"),
            handler: "NetworkOnly",
          },
        ],
      },
    }),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  base: "/",
  build: {
    target: "es2020",
    cssCodeSplit: true,
    modulePreload: { polyfill: false },
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return;
          // Keep recharts/pdfjs in route chunks — a shared vendor-charts chunk was pulled into index.html.
          if (id.includes("firebase")) return "vendor-firebase";
          if (id.includes("@tanstack/react-query")) return "vendor-query";
          if (
            id.includes("react-dom") ||
            id.includes("react-router") ||
            id.includes("scheduler") ||
            /node_modules\/react\//.test(id)
          ) {
            return "vendor-react";
          }
          if (id.includes("@radix-ui") || id.includes("lucide-react")) return "vendor-ui";
        },
      },
    },
  },
};
});