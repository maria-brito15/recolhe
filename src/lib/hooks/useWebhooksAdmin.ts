// lib/hooks/useWebhooksAdmin.ts

import { useFetch } from "./useFetch";
import { useMutation } from "./useMutation";
import { montarQuery } from "../query-string";
import type {
  ListaWebhooksResponse,
  BuscarWebhookResponse,
  CriarWebhookBody,
  CriarWebhookResponse,
  AtualizarWebhookBody,
  AtualizarWebhookResponse,
  FiltrosWebhooks,
  ListaEntregasWebhookResponse,
  FiltrosEntregasWebhook,
  TestarWebhookResponse,
} from "@/types/api";

export function useListarWebhooksAdmin(filtros: FiltrosWebhooks = {}) {
  const query = montarQuery({ page: 1, size: 20, ...filtros });
  return useFetch<ListaWebhooksResponse>(`/api/admin/webhooks?${query}`);
}

export function useBuscarWebhookAdmin(id: string | null) {
  return useFetch<BuscarWebhookResponse>(id ? `/api/admin/webhooks/${id}` : null);
}

export function useCriarWebhookAdmin() {
  return useMutation<CriarWebhookResponse, CriarWebhookBody>({
    method: "POST",
    invalidar: ["/api/admin/webhooks"],
  });
}

export function useAtualizarWebhookAdmin() {
  return useMutation<AtualizarWebhookResponse, AtualizarWebhookBody>({
    method: "PATCH",
    invalidar: ["/api/admin/webhooks"],
  });
}

export function useDeletarWebhookAdmin() {
  return useMutation<{ ok: boolean }>({
    method: "DELETE",
    invalidar: ["/api/admin/webhooks"],
  });
}

export function useTestarWebhookAdmin() {
  return useMutation<TestarWebhookResponse, undefined>({
    method: "POST",
    invalidar: ["/api/admin/webhooks"],
  });
}

export function useListarEntregasWebhookAdmin(
  webhookId: string | null,
  filtros: FiltrosEntregasWebhook = {},
) {
  const query = montarQuery({ page: 1, size: 20, ...filtros });
  return useFetch<ListaEntregasWebhookResponse>(
    webhookId ? `/api/admin/webhooks/${webhookId}/entregas?${query}` : null,
  );
}
