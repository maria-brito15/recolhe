// services/rota.service.ts

import { prisma } from "@/lib/db";
import {
  otimizarRotaColeta,
  OrsIndisponivelError,
} from "@/lib/geo/openrouteservice";
import { calcularDistanciaKm } from "@/lib/geo";

export interface ParadaRota {
  matchId: string;
  excedenteId: string;
  estabelecimentoNome: string;
  tipoAlimento: string;
  quantidadeKg: number;
  latitude: number;
  longitude: number;
}

export interface RotaColetaResponse {
  paradas: ParadaRota[];
  distanciaTotalKm: number;
  duracaoTotalMin: number;
  metodo: "otimizada" | "aproximada";
}

export async function calcularRotaColeta(
  instituicaoId: string,
): Promise<RotaColetaResponse> {
  const instituicao = await prisma.instituicao.findUnique({
    where: { id: instituicaoId },
  });
  if (!instituicao) throw new Error("Instituição não encontrada");

  const matches = await prisma.match.findMany({
    where: { instituicaoId, status: "CONFIRMADO" },
    include: { excedente: { include: { estabelecimento: true } } },
  });

  if (matches.length === 0) {
    return {
      paradas: [],
      distanciaTotalKm: 0,
      duracaoTotalMin: 0,
      metodo: "otimizada",
    };
  }

  type MatchComExcedente = (typeof matches)[number];

  const paradasBrutas = matches
    .filter((m: MatchComExcedente) => m.excedente?.estabelecimento)
    .map((m: MatchComExcedente) => ({
      matchId: m.id,
      excedenteId: m.excedenteId,
      estabelecimentoNome: m.excedente!.estabelecimento!.nome,
      tipoAlimento: m.excedente!.tipoAlimento,
      quantidadeKg: m.excedente!.quantidadeKg,
      latitude: m.excedente!.estabelecimento!.latitude,
      longitude: m.excedente!.estabelecimento!.longitude,
    }));

  try {
    const resultado = await otimizarRotaColeta(
      { latitude: instituicao.latitude, longitude: instituicao.longitude },
      paradasBrutas.map((p: ParadaRota) => ({
        id: p.matchId,
        ponto: { latitude: p.latitude, longitude: p.longitude },
        quantidadeKg: p.quantidadeKg,
      })),
      instituicao.capacidadeKg ?? undefined,
    );

    type OrdemItem = (typeof resultado.ordem)[number];

    const paradasOrdenadas = resultado.ordem
      .map((o: OrdemItem) =>
        paradasBrutas.find((p: ParadaRota) => p.matchId === o.id),
      )
      .filter((p): p is ParadaRota => Boolean(p));

    return {
      paradas: paradasOrdenadas,
      distanciaTotalKm: resultado.distanciaTotalKm,
      duracaoTotalMin: resultado.duracaoTotalMin,
      metodo: "otimizada",
    };
  } catch (erro) {
    if (!(erro instanceof OrsIndisponivelError)) {
      console.error(
        "[rota.service] erro inesperado, usando fallback nearest-neighbor:",
        erro,
      );
    }
    return fallbackNearestNeighbor(instituicao, paradasBrutas);
  }
}

function fallbackNearestNeighbor(
  instituicao: { latitude: number; longitude: number },
  paradas: ParadaRota[],
): RotaColetaResponse {
  const restantes = [...paradas];
  const ordenadas: ParadaRota[] = [];
  let atual = {
    latitude: instituicao.latitude,
    longitude: instituicao.longitude,
  };
  let distanciaTotalKm = 0;

  while (restantes.length > 0) {
    let indiceMaisProximo = 0;
    let menorDistancia = Infinity;

    restantes.forEach((parada, i) => {
      const distancia = calcularDistanciaKm(
        atual.latitude,
        atual.longitude,
        parada.latitude,
        parada.longitude,
      );
      if (distancia < menorDistancia) {
        menorDistancia = distancia;
        indiceMaisProximo = i;
      }
    });

    const proxima = restantes.splice(indiceMaisProximo, 1)[0];
    ordenadas.push(proxima);
    distanciaTotalKm += menorDistancia;
    atual = { latitude: proxima.latitude, longitude: proxima.longitude };
  }

  distanciaTotalKm += calcularDistanciaKm(
    atual.latitude,
    atual.longitude,
    instituicao.latitude,
    instituicao.longitude,
  );

  return {
    paradas: ordenadas,
    distanciaTotalKm: Number(distanciaTotalKm.toFixed(2)),

    duracaoTotalMin: Number((distanciaTotalKm * 2).toFixed(1)),
    metodo: "aproximada",
  };
}
