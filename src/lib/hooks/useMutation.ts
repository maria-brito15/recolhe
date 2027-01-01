// lib/hooks/useMutation.ts

"use client";

import { useState } from "react";
import { mensagemDeErro } from "../erro-api";
import { invalidarCacheCliente } from "./useFetch";

type Opcoes = {
  method?: "POST" | "PUT" | "DELETE" | "PATCH";
  invalidar?: string[];
};

export function useMutation<TResponse, TBody = unknown>(opcoes?: Opcoes) {
  const [data, setData] = useState<TResponse | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function executar(url: string, body?: TBody): Promise<TResponse | null> {
    setData(null);
    setErro(null);
    setCarregando(true);

    try {
      const res = await fetch(url, {
        method: opcoes?.method ?? "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
      });
      const corpo: unknown = await res.json();

      if (!res.ok) {
        setErro(mensagemDeErro(corpo));
        return null;
      }

      opcoes?.invalidar?.forEach(invalidarCacheCliente);
      setData(corpo as TResponse);
      return corpo as TResponse;
    } catch {
      setErro("Falha de conexão. Confira a internet e tente de novo.");
      return null;
    } finally {
      setCarregando(false);
    }
  }

  return { data, carregando, erro, executar };
}
