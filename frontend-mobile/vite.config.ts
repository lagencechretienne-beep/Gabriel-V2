import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { resolve } from "node:path";

/*
 * Version mobile de Gabriel : application navigateur seule (aucun rendu serveur).
 * - développement : `npm run dev` (port 5174), les appels au back-end sont relayés vers Flask ;
 * - production   : `npm run build` écrit app.js / app.css dans ../static/gabriel-mobile/,
 *   servis par Flask (comme le bundle de l'ordinateur). Noms de fichiers fixes, sans hachage.
 */
const backend = process.env["GABRIEL_BACKEND_URL"] || "http://127.0.0.1:5050";
const backendRoutes = [
  "/api", "/analyze", "/status", "/strategize", "/strategies", "/context-chat", "/business-context",
  "/upload-comments-file", "/voice", "/history", "/credits", "/usage", "/profil", "/feedback",
  "/stripe", "/account", "/static", "/login", "/logout",
];

export default defineConfig(({ command }) => ({
  base: command === "build" ? "/static/gabriel-mobile/" : "/",
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": resolve(import.meta.dirname, "src") } },
  server: {
    port: 5174,
    // Flask refuse les écritures dont l'Origin n'est pas la sienne : en développement, on réécrit
    // l'Origin vers celle du back-end. En production la page est servie par Flask (même origine).
    proxy: Object.fromEntries(backendRoutes.map((route) => [route, {
      target: backend,
      changeOrigin: true,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      configure: (proxy: any) => {
        proxy.on("proxyReq", (req: { setHeader: (name: string, value: string) => void }) => { req.setHeader("Origin", backend); req.setHeader("Referer", `${backend}/`); });
      },
    }])),
  },
  build: {
    outDir: resolve(import.meta.dirname, "../static/gabriel-mobile"),
    emptyOutDir: true,
    cssCodeSplit: false,
    rollupOptions: {
      input: resolve(import.meta.dirname, "src/main.tsx"),
      output: {
        entryFileNames: "app.js",
        chunkFileNames: "chunk-[name].js",
        assetFileNames: (asset) => (asset.names?.some((n) => n.endsWith(".css")) ? "app.css" : "[name][extname]"),
      },
    },
  },
}));
