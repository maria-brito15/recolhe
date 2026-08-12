// lib/hooks/useExcedentes.ts

import { useFetch } from "./useFetch";
import { useMutation } from "./useMutation";
import type {
  ListaExcedentesResponse,
  BuscarExcedenteResponse,
  CriarExcedenteBody,
  CriarExcedenteResponse,
  AtualizarExcedenteBody,
  AtualizarExcedenteResponse,
  FiltrosExcedentes,
} from "@/types/api";

function montarQuery(filtros: FiltrosExcedentes): string {
  const params = new URLSearchParams();
  Object.entries(filtros).forEach(([chave, valor]) => {
    if (valor !== undefined && valor !== null && valor !== "") {
      params.set(chave, String(valor));
    }
  });
  return params.toString();
}

export function useListarExcedentes(filtros: FiltrosExcedentes = {}) {
  const query = montarQuery({ page: 1, size: 12, ...filtros });
  return useFetch<ListaExcedentesResponse>(`/api/excedentes?${query}`);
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
    method: "PUT",
    invalidar: ["/api/excedentes"],
  });
}

export function useDeletarExcedente() {
  return useMutation<{ ok: boolean }>({
    method: "DELETE",
    invalidar: ["/api/excedentes"],
  });
}
