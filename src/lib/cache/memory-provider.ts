// lib/cache/memory-provider.ts

import type { CacheProvider } from "./contracts";

type Entrada = { valor: unknown; expiraEm: number };

const MAX_ENTRADAS = 1_000;

export class MemoryCacheProvider implements CacheProvider {
  private store = new Map<string, Entrada>();

  async get<T>(chave: string): Promise<T | null> {
    const entrada = this.store.get(chave);
    if (!entrada) return null;
    if (Date.now() > entrada.expiraEm) {
      this.store.delete(chave);
      return null;
    }
    return entrada.valor as T;
  }

  async set<T>(chave: string, valor: T, ttlSegundos: number): Promise<void> {
    // Os filtros da URL entram na chave, então o número de chaves não tem limite natural.
    if (this.store.size >= MAX_ENTRADAS && !this.store.has(chave)) {
      const maisAntiga = this.store.keys().next().value;
      if (maisAntiga !== undefined) this.store.delete(maisAntiga);
    }
    this.store.set(chave, { valor, expiraEm: Date.now() + ttlSegundos * 1000 });
  }

  async del(chave: string): Promise<void> {
    this.store.delete(chave);
  }

  async delPattern(prefixo: string): Promise<void> {
    for (const chave of this.store.keys()) {
      if (chave.startsWith(prefixo)) this.store.delete(chave);
    }
  }
}
