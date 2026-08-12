// lib/http/medir-rota.ts
//
// Wrapper fino para medir a duração de um handler de rota (GET/POST/etc.)
// e registrar em MetricaRota, sem exigir reescrever a lógica interna da
// rota. Aplicação em uma rota existente é uma troca de 1 linha:
//
//   export async function GET(request: NextRequest) { ... }
//   ->
//   export const GET = medirRota("/api/excedentes", "GET", async (request) => { ... });
//
// Não bloqueia a resposta: o registro em banco acontece depois do handler
// responder, de forma fire-and-forget.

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
