// lib/http/responses.ts

import { NextResponse } from "next/server";

export function erroResponse(mensagem: string, status: number): NextResponse {
  return NextResponse.json({ erro: mensagem }, { status });
}

export const ERROS = {
  naoAutorizado: () => erroResponse("Não autorizado", 401),
  acessoNegado: () => erroResponse("Acesso negado", 403),
  dadosInvalidos: (detalhes?: unknown) =>
    NextResponse.json({ erro: "Dados inválidos", detalhes }, { status: 400 }),
  naoEncontrado: (recurso: string) =>
    erroResponse(`${recurso} não encontrado`, 404),
  interno: (contexto: string) => erroResponse(`Erro ao ${contexto}`, 500),
  muitasTentativas: () =>
    erroResponse("Muitas tentativas. Aguarde um pouco e tente de novo.", 429),
  conflito: (mensagem: string) => erroResponse(mensagem, 409),
} as const;
