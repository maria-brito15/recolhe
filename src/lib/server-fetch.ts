import { headers } from "next/headers";

/**
 * Monta a URL absoluta para chamadas internas de API a partir de Server
 * Components, reaproveitando o host da requisição atual.
 */
export async function urlAbsoluta(caminho: string): Promise<string> {
  const h = await headers();
  const host = h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? "http";
  return `${proto}://${host}${caminho}`;
}

/**
 * Busca dados de uma rota interna no servidor, retornando `fallback` em caso
 * de falha (ex.: banco de dados ainda não provisionado no ambiente).
 */
export async function buscarComFallback<T>(
  caminho: string,
  fallback: T,
  init?: RequestInit,
): Promise<T> {
  try {
    const url = await urlAbsoluta(caminho);
    const res = await fetch(url, { cache: "no-store", ...init });
    if (!res.ok) return fallback;
    return (await res.json()) as T;
  } catch {
    return fallback;
  }
}
