// lib/hooks/useInstituicoes.ts

import { useFetch } from "./useFetch";
import { useMutation } from "./useMutation";
import type {
  ListaInstituicoesResponse,
  BuscarInstituicaoResponse,
  CriarInstituicaoBody,
  CriarInstituicaoResponse,
  AtualizarInstituicaoBody,
  AtualizarInstituicaoResponse,
  FiltrosInstituicoes,
} from "@/types/api";

function montarQuery(filtros: FiltrosInstituicoes): string {
  const params = new URLSearchParams();
  Object.entries(filtros).forEach(([chave, valor]) => {
    if (valor !== undefined && valor !== null && valor !== "") {
      params.set(chave, String(valor));
    }
  });
  return params.toString();
}

export function useListarInstituicoes(filtros: FiltrosInstituicoes = {}) {
  const query = montarQuery(filtros);
  return useFetch<ListaInstituicoesResponse>(
    query ? `/api/instituicoes?${query}` : "/api/instituicoes",
  );
}

export function useBuscarInstituicao(id: string | null) {
  return useFetch<BuscarInstituicaoResponse>(
    id ? `/api/instituicoes/${id}` : null,
  );
}

export function useCriarInstituicao() {
  return useMutation<CriarInstituicaoResponse, CriarInstituicaoBody>({
    method: "POST",
    invalidar: ["/api/instituicoes"],
  });
}

export function useAtualizarInstituicao() {
  return useMutation<AtualizarInstituicaoResponse, AtualizarInstituicaoBody>({
    method: "PUT",
    invalidar: ["/api/instituicoes"],
  });
}

export function useDeletarInstituicao() {
  return useMutation<{ ok: boolean }>({
    method: "DELETE",
    invalidar: ["/api/instituicoes"],
  });
}
