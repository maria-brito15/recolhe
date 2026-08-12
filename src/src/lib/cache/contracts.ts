// lib/cache/contracts.ts

export interface CacheProvider {
  get<T>(chave: string): Promise<T | null>;
  set<T>(chave: string, valor: T, ttlSegundos: number): Promise<void>;
  del(chave: string): Promise<void>;
  delPattern(prefixo: string): Promise<void>;
}
