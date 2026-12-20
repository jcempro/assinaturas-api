/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
import { defineConfig } from "vite";
import path from "node:path";
export default defineConfig({
  root: "src/site",
  publicDir: "public",
  esbuild: { jsx: "automatic", jsxImportSource: "preact" },
  build: {
    outDir: "../../dist/web",
    emptyOutDir: true,
    rollupOptions: {
      input: [
        "index.html",
        "404.html",
        "portal/index.html",
        "admin/index.html",
      ].map((f) => path.resolve("src/site", f)),
    },
  },
  server: {
    fs: { allow: [path.resolve("src"), path.resolve("node_modules")] },
  },
});
