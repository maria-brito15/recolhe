// lib/hooks/useMatch.ts

import { useFetch } from "./useFetch";
import { useMutation } from "./useMutation";
import { montarQuery } from "../query-string";
import type {
  CriarMatchBody,
  CriarMatchResponse,
  AtualizarMatchBody,
  AtualizarMatchResponse,
  MetricsResponse,
  ListaMatchesResponse,
  FiltrosMatches,
  RotaResponse,
} from "@/types/api";

export function useListarMatches(filtros: FiltrosMatches | null = {}) {
  const query = montarQuery({ page: 1, size: 12, ...filtros });
  return useFetch<ListaMatchesResponse>(filtros ? `/api/match?${query}` : null);
}

export function useGerarMatches() {
  return useMutation<CriarMatchResponse, CriarMatchBody>({
    method: "POST",
    invalidar: ["/api/excedentes", "/api/match"],
  });
}

export function useAtualizarStatusMatch() {
  return useMutation<AtualizarMatchResponse, AtualizarMatchBody>({
    method: "PATCH",
    invalidar: ["/api/excedentes", "/api/metrics", "/api/match"],
  });
}

export function useMetrics() {
  return useFetch<MetricsResponse>("/api/metrics");
}

export function useRotaColeta(instituicaoId: string | null) {
  return useFetch<RotaResponse>(instituicaoId ? `/api/instituicoes/${instituicaoId}/rota` : null);
}
