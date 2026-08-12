// lib/hooks/useFetch.ts

"use client";

import { useState, useEffect } from "react";

type Estado<T> = {
  data: T | null;
  carregando: boolean;
  erro: string | null;
};

const memoryCache = new Map<string, { data: unknown; expiraEm: number }>();
const TTL_CLIENTE_MS = 30_000;

function getCached<T>(url: string): T | null {
  const entrada = memoryCache.get(url);
  if (!entrada) return null;
  if (Date.now() > entrada.expiraEm) {
    memoryCache.delete(url);
    return null;
  }
  return entrada.data as T;
}

function setCached<T>(url: string, data: T): void {
  memoryCache.set(url, { data, expiraEm: Date.now() + TTL_CLIENTE_MS });
}

export function invalidarCacheCliente(prefixo: string): void {
  for (const chave of memoryCache.keys()) {
    if (chave.includes(prefixo)) memoryCache.delete(chave);
  }
}

export function useFetch<T>(url: string | null, options?: RequestInit) {
  const dadoInicial = url ? getCached<T>(url) : null;
  const [estado, setEstado] = useState<Estado<T>>({
    data: dadoInicial,
    carregando: !!url && dadoInicial === null,
    erro: null,
  });

  const executar = async (customUrl?: string): Promise<T | null> => {
    const urlParaFetch = customUrl || url;
    if (!urlParaFetch) return null;

    setEstado({ data: null, carregando: true, erro: null });

    try {
      const res = await fetch(urlParaFetch, {
        credentials: "include",
        ...options,
      });
      if (!res.ok) throw new Error(`Erro ${res.status}`);
      const data = (await res.json()) as T;
      setCached(urlParaFetch, data);
      setEstado({ data, carregando: false, erro: null });
      return data;
    } catch (err) {
      const mensagem = err instanceof Error ? err.message : "Erro desconhecido";
      setEstado({ data: null, carregando: false, erro: mensagem });
      return null;
    }
  };

  useEffect(() => {
    let ativo = true;
    if (!url) return;

    const cached = getCached<T>(url);

    (async () => {
      if (cached === null && ativo) {
        setEstado({ data: null, carregando: true, erro: null });
      }

      try {
        const res = await fetch(url, { credentials: "include", ...options });
        if (!res.ok) throw new Error(`Erro ${res.status}`);
        const fresh = (await res.json()) as T;
        setCached(url, fresh);

        if (!ativo) return;

        if (
          cached === null ||
          JSON.stringify(fresh) !== JSON.stringify(cached)
        ) {
          setEstado({ data: fresh, carregando: false, erro: null });
        }
      } catch (err) {
        if (!ativo) return;
        const mensagem =
          err instanceof Error ? err.message : "Erro desconhecido";
        setEstado({ data: cached, carregando: false, erro: mensagem });
      }
    })();

    return () => {
      ativo = false;
    };
  }, [url]);

  return { ...estado, executar };
}
