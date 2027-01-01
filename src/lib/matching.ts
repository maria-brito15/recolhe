// lib/matching.ts

import { calcularDistanciaKm } from "./geo";
import {
  calcularMatrizDistancias,
  OrsIndisponivelError,
} from "./geo/openrouteservice";
import type { Instituicao } from "@/types/domain";

export interface CandidatoMatch {
  instituicao: Instituicao;
  distanciaKm: number;
  duracaoMin?: number;
  distanciaReal: boolean;
}

/**
 * Ordena candidatos por um sorteio ponderado pela proximidade (algoritmo de
 * Efraimidis-Spirakis), não por distância pura: instituições mais próximas
 * têm MAIOR PROBABILIDADE de ficar nas primeiras posições, mas a ordem não
 * é determinística. Isso é intencional — evita que a instituição mais
 * próxima de cada excedente monopolize sempre a primeira posição da fila,
 * distribuindo chances entre instituições próximas.
 *
 * Atenção ao usar `posicao`/`distanciaKm` no restante do sistema (UI,
 * webhooks, notificações): comunique como "ordem de prioridade" e não como
 * "mais perto primeiro", para não prometer uma garantia que este algoritmo
 * não oferece.
 */
function ordenarPorProximidadePonderada(
  candidatos: CandidatoMatch[],
): CandidatoMatch[] {
  return candidatos
    .map((candidato) => {
      const peso = 1 / (candidato.distanciaKm + 0.5);
      const chave = Math.pow(Math.random(), 1 / peso);
      return { candidato, chave };
    })
    .sort((a, b) => b.chave - a.chave)
    .map(({ candidato }) => candidato);
}

export function encontrarCandidatos(
  excedente: { latitude: number; longitude: number; quantidadeKg: number },
  instituicoes: Instituicao[],
  raioKm = 10,
): CandidatoMatch[] {
  const filtrados = instituicoes
    .map((instituicao) => ({
      instituicao,
      distanciaKm: calcularDistanciaKm(
        excedente.latitude,
        excedente.longitude,
        instituicao.latitude,
        instituicao.longitude,
      ),
      distanciaReal: false as const,
    }))
    .filter((candidato) => candidato.distanciaKm <= raioKm)
    .filter((candidato) => {
      if (!candidato.instituicao.capacidadeKg) return true;
      return candidato.instituicao.capacidadeKg >= excedente.quantidadeKg;
    });

  return ordenarPorProximidadePonderada(filtrados);
}

export async function refinarComDistanciaReal(
  excedente: { latitude: number; longitude: number },
  candidatos: CandidatoMatch[],
  maxCandidatos = 5,
): Promise<CandidatoMatch[]> {
  if (candidatos.length === 0) return candidatos;

  const topCandidatos = candidatos.slice(0, maxCandidatos);
  const restante = candidatos.slice(maxCandidatos);

  try {
    const distanciasReais = await calcularMatrizDistancias(
      { latitude: excedente.latitude, longitude: excedente.longitude },
      topCandidatos.map((c) => ({
        latitude: c.instituicao.latitude,
        longitude: c.instituicao.longitude,
      })),
    );

    const refinados: CandidatoMatch[] = topCandidatos.map((c, i) => ({
      ...c,
      distanciaKm: distanciasReais[i]?.distanciaKm ?? c.distanciaKm,
      duracaoMin: distanciasReais[i]?.duracaoMin,
      distanciaReal: distanciasReais[i] != null,
    }));

    return [...refinados, ...restante];
  } catch (erro) {
    if (!(erro instanceof OrsIndisponivelError)) {
      console.error(
        "[matching] erro inesperado ao refinar distâncias, mantendo Haversine:",
        erro,
      );
    }
    return candidatos;
  }
}
