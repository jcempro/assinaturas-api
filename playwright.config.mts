/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "testes/browser",
  testMatch: "**/*.spec.ts",
  timeout: 60000,
  workers: 2,
  use: {
    baseURL: "http://127.0.0.1:4198",
    locale: "pt-BR",
    reducedMotion: "reduce",
  },
  webServer: {
    command:
      "node node_modules/vite/bin/vite.js preview --port 4198 --strictPort --host 127.0.0.1",
    url: "http://127.0.0.1:4198/",
    timeout: 60000,
  },
  projects: ["chromium", "firefox", "webkit"].map((browserName) => ({
    name: browserName,
    use: { browserName: browserName as "chromium" | "firefox" | "webkit" },
  })),
});
