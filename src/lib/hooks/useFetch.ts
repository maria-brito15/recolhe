// lib/hooks/useFetch.ts

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { mensagemDeErro } from "../erro-api";

interface Resultado<T> {
  url: string;
  data: T | null;
  erro: string | null;
}

/** Última resposta de cada URL: aparece na hora ao voltar para a tela, enquanto a nova é buscada. */
const ultimas = new Map<string, unknown>();

export function invalidarCacheCliente(prefixo: string): void {
  for (const chave of ultimas.keys()) {
    if (chave.includes(prefixo)) ultimas.delete(chave);
  }
}

export function useFetch<T>(url: string | null) {
  const [resultado, setResultado] = useState<Resultado<T> | null>(null);
  const pedidoAtual = useRef(0);

  const executar = useCallback(async (): Promise<void> => {
    if (!url) return;
    const pedido = ++pedidoAtual.current;

    let novo: Resultado<T>;
    try {
      const res = await fetch(url, { credentials: "include" });
      const corpo: unknown = await res.json();
      novo = res.ok
        ? { url, data: corpo as T, erro: null }
        : { url, data: null, erro: mensagemDeErro(corpo) };
    } catch {
      novo = { url, data: null, erro: "Falha de conexão. Confira a internet e tente de novo." };
    }

    // Uma resposta atrasada não pode sobrescrever a de um filtro mais novo.
    if (pedido !== pedidoAtual.current) return;
    if (novo.data !== null) ultimas.set(url, novo.data);
    setResultado(novo);
  }, [url]);

  useEffect(() => {
    void (async () => executar())();
    return () => {
      // É um contador, não um elemento: aqui queremos mesmo o valor mais recente.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      pedidoAtual.current++;
    };
  }, [executar]);

  const atual = resultado?.url === url ? resultado : null;
  const data = atual ? atual.data : url ? ((ultimas.get(url) as T | undefined) ?? null) : null;
  const erro = atual?.erro ?? null;

  return { data, erro, carregando: !!url && data === null && erro === null, executar };
}
