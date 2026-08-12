// lib/http/medir-rota.ts

import type { NextRequest, NextResponse } from "next/server";
import { registrarDesempenho } from "@/lib/desempenho";

type HandlerRota = (
  request: NextRequest,
  contexto?: unknown,
) => Promise<NextResponse> | NextResponse;

export function medirRota(
  rota: string,
  metodo: string,
  handler: HandlerRota,
): HandlerRota {
  return async (request, contexto) => {
    const inicio = performance.now();
    const resposta = await handler(request, contexto);
    const duracaoMs = performance.now() - inicio;

    void registrarDesempenho(rota, metodo, duracaoMs, resposta.status);

    return resposta;
  };
}
