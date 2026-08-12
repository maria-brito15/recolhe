import { headers } from "next/headers";

export async function urlAbsoluta(caminho: string): Promise<string> {
  const h = await headers();
  const host = h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? "http";
  return `${proto}://${host}${caminho}`;
}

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
