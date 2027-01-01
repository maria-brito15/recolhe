import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    include: ["tests/**/*.test.ts"],
    globalSetup: "./tests/preparar-banco.ts",
    setupFiles: ["./tests/depois-da-resposta.ts"],
    // Os testes de integração dividem o mesmo banco.
    fileParallelism: false,
    testTimeout: 20_000,
  },
});
