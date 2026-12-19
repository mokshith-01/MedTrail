import path from "node:path";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

function vercelSpaCompat() {
  const virtualDocId = "\0base44:document";
  const virtualRuntimeId = "\0base44:runtime";
  return {
    name: "vercel-spa-compat",
    enforce: "pre",
    resolveId(id) {
      if (id === "base44:document") return virtualDocId;
      if (id === "base44:runtime") return virtualRuntimeId;
      return null;
    },
    load(id) {
      if (id === virtualDocId) {
        return "export function Base44Scripts() { return null; }";
      }
      if (id === virtualRuntimeId) {
        return "export const secrets = { get() { return undefined; } };";
      }
      return null;
    },
    transform(code, id) {
      if (id.replace(/\\/g, "/").endsWith("/src/routes/__root.jsx")) {
        return code.replace(/shellComponent:\s*RootDocument,\s*/g, "");
      }
      return null;
    },
  };
}

export default defineConfig({
  root: path.resolve(import.meta.dirname, "vercel-spa"),
  base: "/",
  publicDir: false,
  plugins: [
    vercelSpaCompat(),
    tanstackRouter({
      routesDirectory: path.resolve(import.meta.dirname, "src/routes"),
      generatedRouteTree: path.resolve(import.meta.dirname, "src/routeTree.gen.ts"),
    }),
    react(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
    },
  },
  css: {
    postcss: path.resolve(import.meta.dirname, "postcss.config.js"),
  },
  build: {
    outDir: path.resolve(import.meta.dirname, "dist-vercel"),
    emptyOutDir: true,
  },
});
