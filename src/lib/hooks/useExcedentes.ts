// lib/hooks/useExcedentes.ts

import { useFetch } from "./useFetch";
import { useMutation } from "./useMutation";
import { montarQuery } from "../query-string";
import type {
  ListaExcedentesResponse,
  BuscarExcedenteResponse,
  CriarExcedenteBody,
  CriarExcedenteResponse,
  AtualizarExcedenteBody,
  AtualizarExcedenteResponse,
  FiltrosExcedentes,
} from "@/types/api";

export function useListarExcedentes(filtros: FiltrosExcedentes | null = {}) {
  const query = montarQuery({ page: 1, size: 12, ...filtros });
  return useFetch<ListaExcedentesResponse>(filtros ? `/api/excedentes?${query}` : null);
}

export function useBuscarExcedente(id: string | null) {
  return useFetch<BuscarExcedenteResponse>(id ? `/api/excedentes/${id}` : null);
}

export function useCriarExcedente() {
  return useMutation<CriarExcedenteResponse, CriarExcedenteBody>({
    method: "POST",
    invalidar: ["/api/excedentes"],
  });
}

export function useAtualizarExcedente() {
  return useMutation<AtualizarExcedenteResponse, AtualizarExcedenteBody>({
    method: "PATCH",
    invalidar: ["/api/excedentes"],
  });
}

export function useDeletarExcedente() {
  return useMutation<{ ok: boolean }>({
    method: "DELETE",
    invalidar: ["/api/excedentes"],
  });
}
