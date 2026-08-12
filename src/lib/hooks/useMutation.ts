// lib/hooks/useMutation.ts

"use client";

import { useState } from "react";
import { invalidarCacheCliente } from "./useFetch";

type Opcoes = {
  method?: "POST" | "PUT" | "DELETE" | "PATCH";
  credentials?: RequestCredentials;
  invalidar?: string[];
};

type ApiErroResponse = { erro?: string; error?: string };

export function useMutation<TResponse, TBody = unknown>(opcoes?: Opcoes) {
  const [data, setData] = useState<TResponse | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function executar(
    url: string,
    body?: TBody,
  ): Promise<TResponse | null> {
    setData(null);
    setCarregando(true);
    setErro(null);

    try {
      const isFormData = body instanceof FormData;

      const res = await fetch(url, {
        method: opcoes?.method ?? "POST",
        credentials: opcoes?.credentials ?? "include",
        headers: isFormData
          ? undefined
          : { "Content-Type": "application/json" },
        body: isFormData ? body : body ? JSON.stringify(body) : undefined,
      });

      const responseData = (await res.json()) as TResponse;

      if (!res.ok) {
        const errData = responseData as ApiErroResponse;
        const mensagem = errData.erro ?? errData.error ?? "Erro desconhecido";
        setErro(mensagem);
        setCarregando(false);
        return null;
      }

      setData(responseData);
      setCarregando(false);

      if (opcoes?.invalidar) {
        opcoes.invalidar.forEach(invalidarCacheCliente);
      }

      return responseData;
    } catch {
      setErro("Falha de conexão");
      setCarregando(false);
      return null;
    }
  }

  return { data, carregando, erro, executar };
}
