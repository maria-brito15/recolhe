// lib/cache/index.ts

import { MemoryCacheProvider } from "./memory-provider";
import { PREFIX } from "./keys";
import type { CacheProvider } from "./contracts";

const provider: CacheProvider = new MemoryCacheProvider();

export async function comCache<T>(
  chave: string,
  ttl: number,
  fetcher: () => Promise<T>,
): Promise<T> {
  const cached = await provider.get<T>(chave);
  if (cached !== null) return cached;

  const fresh = await fetcher();
  await provider.set(chave, fresh, ttl);
  return fresh;
}

export async function invalidarCache(
  recurso: keyof typeof PREFIX,
): Promise<void> {
  await provider.delPattern(`${PREFIX[recurso]}`);
}

export async function invalidarCaches(
  recursos: (keyof typeof PREFIX)[],
): Promise<void> {
  await Promise.all(recursos.map(invalidarCache));
}

export const invalidarChave = (chave: string) => provider.del(chave);

export * from "./ttl";
export * from "./keys";
export * from "./contracts";
