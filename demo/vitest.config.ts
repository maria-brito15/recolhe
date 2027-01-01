import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const daRaiz = (caminho: string) => fileURLToPath(new URL(`../${caminho}`, import.meta.url));

/** A suíte do app, sem mudanças, sobre o mesmo banco da demonstração. */
export default defineConfig({
  root: daRaiz("."),
  resolve: {
    alias: [
      { find: "@/lib/db", replacement: daRaiz("demo/testes-db.ts") },
      { find: "@", replacement: daRaiz("src") },
    ],
  },
  test: {
    include: ["tests/**/*.test.ts"],
    setupFiles: ["./tests/depois-da-resposta.ts"],
    fileParallelism: false,
    testTimeout: 20_000,
    env: { GEMINI_API_KEY: "", OPENROUTESERVICE_API_KEY: "", RESEND_API_KEY: "" },
  },
});
