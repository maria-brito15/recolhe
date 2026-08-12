// lib/hooks/useMatch.ts

import { useFetch } from "./useFetch";
import { useMutation } from "./useMutation";
import type {
  CriarMatchBody,
  CriarMatchResponse,
  AtualizarMatchBody,
  AtualizarMatchResponse,
  MetricsResponse,
  ListaMatchesResponse,
  FiltrosMatches,
} from "@/types/api";

function montarQuery(filtros: FiltrosMatches): string {
  const params = new URLSearchParams();
  Object.entries(filtros).forEach(([chave, valor]) => {
    if (valor !== undefined && valor !== null && valor !== "") {
      params.set(chave, String(valor));
    }
  });
  return params.toString();
}

export function useListarMatches(filtros: FiltrosMatches = {}) {
  const query = montarQuery({ page: 1, size: 12, ...filtros });
  return useFetch<ListaMatchesResponse>(`/api/match?${query}`);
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
