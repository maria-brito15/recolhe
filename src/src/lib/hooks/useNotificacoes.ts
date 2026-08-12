// lib/hooks/useNotificacoes.ts

import { useFetch } from "./useFetch";
import { useMutation } from "./useMutation";
import { montarQuery } from "../query-string";
import type {
  ListaNotificacoesEmailResponse,
  FiltrosNotificacoesEmail,
  ReenviarNotificacaoEmailResponse,
  ObterPreferenciaNotificacaoResponse,
  AtualizarPreferenciaNotificacaoBody,
  AtualizarPreferenciaNotificacaoResponse,
} from "@/types/api";

export function useListarNotificacoesEmailAdmin(filtros: FiltrosNotificacoesEmail = {}) {
  const query = montarQuery({ page: 1, size: 20, ...filtros });
  return useFetch<ListaNotificacoesEmailResponse>(`/api/admin/notificacoes-email?${query}`);
}

export function useReenviarNotificacaoEmailAdmin() {
  return useMutation<ReenviarNotificacaoEmailResponse, undefined>({
    method: "POST",
    invalidar: ["/api/admin/notificacoes-email"],
  });
}

export function usePreferenciaNotificacao() {
  return useFetch<ObterPreferenciaNotificacaoResponse>("/api/usuario/preferencia-notificacao");
}

export function useAtualizarPreferenciaNotificacao() {
  return useMutation<
    AtualizarPreferenciaNotificacaoResponse,
    AtualizarPreferenciaNotificacaoBody
  >({
    method: "PATCH",
    invalidar: ["/api/usuario/preferencia-notificacao"],
  });
}
