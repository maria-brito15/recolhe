// lib/ai/previsao-ia.ts

import { gerarJSON, GeminiIndisponivelError } from "./gemini";
import { preverExcedenteKg } from "@/lib/previsao";
import type { TipoEstabelecimento } from "@/types/domain";

export interface ContextoPrevisao {
  nomeEstabelecimento: string;
  tipoEstabelecimento: TipoEstabelecimento;
  tipoAlimento: string;
  historicoVendasKg: number[];
  estoqueAtualKg: number;
  dataReferencia: Date;
}

export type ConfiancaPrevisao = "baixa" | "media" | "alta";

export interface ResultadoPrevisao {
  excedentePrevistoKg: number;
  confianca: ConfiancaPrevisao;
  explicacao: string;
  fonte: "ia" | "heuristica";
}

interface RespostaIA {
  excedente_previsto_kg: number;
  confianca: ConfiancaPrevisao;
  explicacao: string;
}

const SYSTEM_INSTRUCTION = `
Você é o motor de previsão de excedentes de alimentos do ReColhe, uma plataforma
que conecta feiras, mercados e produtores a instituições sociais antes que o
alimento seja desperdiçado.

Dado o histórico de vendas, o estoque atual e o contexto (tipo de estabelecimento,
tipo de alimento, dia da semana, época do ano), estime quantos quilos devem sobrar
como excedente (não vendido) e explique o raciocínio em 1-2 frases, em português,
para um usuário leigo.

Considere fatores de sazonalidade quando fizer sentido: fins de semana e véspera de
feriado costumam ter mais movimento (menos excedente); alimentos perecíveis (folhas,
frutas) têm excedente mais crítico que grãos/tubérculos.

Responda SOMENTE com um JSON no formato:
{"excedente_previsto_kg": number, "confianca": "baixa" | "media" | "alta", "explicacao": string}
Se o excedente previsto for zero ou negativo, retorne 0.
`.trim();

function montarPrompt(ctx: ContextoPrevisao): string {
  const diaSemana = ctx.dataReferencia.toLocaleDateString("pt-BR", {
    weekday: "long",
  });
  const mes = ctx.dataReferencia.toLocaleDateString("pt-BR", { month: "long" });

  return `
Estabelecimento: ${ctx.nomeEstabelecimento} (${ctx.tipoEstabelecimento})
Tipo de alimento: ${ctx.tipoAlimento}
Histórico de vendas/consumo (kg, do mais antigo ao mais recente): ${JSON.stringify(ctx.historicoVendasKg)}
Estoque atual (kg): ${ctx.estoqueAtualKg}
Data de referência: ${diaSemana}, mês de ${mes}
`.trim();
}

function validarResposta(dados: unknown): dados is RespostaIA {
  if (!dados || typeof dados !== "object") return false;
  const d = dados as Record<string, unknown>;
  return (
    typeof d.excedente_previsto_kg === "number" &&
    typeof d.explicacao === "string" &&
    (d.confianca === "baixa" ||
      d.confianca === "media" ||
      d.confianca === "alta")
  );
}

function fallbackHeuristico(ctx: ContextoPrevisao): ResultadoPrevisao {
  const kg = preverExcedenteKg(ctx.historicoVendasKg, ctx.estoqueAtualKg);
  return {
    excedentePrevistoKg: kg,
    confianca: "baixa",
    explicacao:
      kg > 0
        ? `Estimativa simplificada: estoque (${ctx.estoqueAtualKg}kg) menos a média histórica de vendas. IA indisponível no momento.`
        : "Sem excedente previsto pela estimativa simplificada (IA indisponível no momento).",
    fonte: "heuristica",
  };
}

export async function preverExcedenteComIA(
  ctx: ContextoPrevisao,
): Promise<ResultadoPrevisao> {
  if (ctx.historicoVendasKg.length === 0) {
    return {
      excedentePrevistoKg: 0,
      confianca: "baixa",
      explicacao: "Sem histórico de vendas suficiente para gerar uma previsão.",
      fonte: "heuristica",
    };
  }

  try {
    const resposta = await gerarJSON<unknown>(montarPrompt(ctx), {
      systemInstruction: SYSTEM_INSTRUCTION,
      temperature: 0.2,
    });

    if (!validarResposta(resposta)) {
      throw new Error("Resposta da IA em formato inesperado");
    }

    return {
      excedentePrevistoKg: Math.max(
        0,
        Number(resposta.excedente_previsto_kg.toFixed(2)),
      ),
      confianca: resposta.confianca,
      explicacao: resposta.explicacao,
      fonte: "ia",
    };
  } catch (erro) {
    if (!(erro instanceof GeminiIndisponivelError)) {
      console.error("[previsao-ia] erro inesperado, usando fallback:", erro);
    }
    return fallbackHeuristico(ctx);
  }
}
