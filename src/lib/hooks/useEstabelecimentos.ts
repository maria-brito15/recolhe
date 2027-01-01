// lib/hooks/useEstabelecimentos.ts

import { useFetch } from "./useFetch";
import { useMutation } from "./useMutation";
import type {
  ListaEstabelecimentosResponse,
  BuscarEstabelecimentoResponse,
  CriarEstabelecimentoBody,
  CriarEstabelecimentoResponse,
  AtualizarEstabelecimentoBody,
  AtualizarEstabelecimentoResponse,
} from "@/types/api";

export function useListarEstabelecimentos() {
  return useFetch<ListaEstabelecimentosResponse>("/api/estabelecimentos");
}

export function useBuscarEstabelecimento(id: string | null) {
  return useFetch<BuscarEstabelecimentoResponse>(
    id ? `/api/estabelecimentos/${id}` : null,
  );
}

export function useCriarEstabelecimento() {
  return useMutation<CriarEstabelecimentoResponse, CriarEstabelecimentoBody>({
    method: "POST",
    invalidar: ["/api/estabelecimentos"],
  });
}

export function useAtualizarEstabelecimento() {
  return useMutation<
    AtualizarEstabelecimentoResponse,
    AtualizarEstabelecimentoBody
  >({
    method: "PATCH",
    invalidar: ["/api/estabelecimentos"],
  });
}

export function useDeletarEstabelecimento() {
  return useMutation<{ ok: boolean }>({
    method: "DELETE",
    invalidar: ["/api/estabelecimentos"],
  });
}
