import { afterEach, vi } from "vitest";

const pendentes = vi.hoisted(() => new Set<Promise<unknown>>());

// Nos testes não há requisição: guarda as tarefas de `after` para esperá-las antes de limpar o banco.
vi.mock("next/server", async (original) => ({
  ...(await original<typeof import("next/server")>()),
  after: (tarefa: () => Promise<unknown>) => {
    const promessa = tarefa().finally(() => pendentes.delete(promessa));
    pendentes.add(promessa);
  },
}));

afterEach(async () => {
  while (pendentes.size > 0) await Promise.all(pendentes);
});
