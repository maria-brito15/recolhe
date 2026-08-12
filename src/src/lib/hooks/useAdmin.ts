// lib/hooks/useAdmin.ts

import { useFetch } from "./useFetch";
import { useMutation } from "./useMutation";
import { montarQuery } from "../query-string";
import type {
  ListaUsuariosResponse,
  BuscarUsuarioAdminResponse,
  CriarUsuarioAdminBody,
  CriarUsuarioAdminResponse,
  AtualizarUsuarioAdminBody,
  AtualizarUsuarioAdminResponse,
  FiltrosUsuariosAdmin,
  ListaLogsResponse,
  FiltrosLogsAdmin,
  ListaAcoesResponse,
  DashboardAdminResponse,
  MetricasGlobaisResponse,
  ListaErrosResponse,
  FiltrosErros,
  BuscarErroResponse,
  AtualizarErroBody,
  AtualizarErroResponse,
  DesempenhoResponse,
  FiltrosDesempenho,
} from "@/types/admin";

// ----- dashboard -----

export function useDashboardAdmin() {
  return useFetch<DashboardAdminResponse>("/api/admin/dashboard");
}

export function useMetricasGlobaisAdmin() {
  return useFetch<MetricasGlobaisResponse>("/api/admin/metricas-globais");
}

// ----- usuários -----

export function useListarUsuariosAdmin(filtros: FiltrosUsuariosAdmin = {}) {
  const query = montarQuery({ page: 1, size: 20, ...filtros });
  return useFetch<ListaUsuariosResponse>(`/api/admin/usuarios?${query}`);
}

export function useBuscarUsuarioAdmin(id: string | null) {
  return useFetch<BuscarUsuarioAdminResponse>(id ? `/api/admin/usuarios/${id}` : null);
}

export function useCriarUsuarioAdmin() {
  return useMutation<CriarUsuarioAdminResponse, CriarUsuarioAdminBody>({
    method: "POST",
    invalidar: ["/api/admin/usuarios"],
  });
}

export function useAtualizarUsuarioAdmin() {
  return useMutation<AtualizarUsuarioAdminResponse, AtualizarUsuarioAdminBody>({
    method: "PATCH",
    invalidar: ["/api/admin/usuarios"],
  });
}

export function useDeletarUsuarioAdmin() {
  return useMutation<{ ok: boolean }>({
    method: "DELETE",
    invalidar: ["/api/admin/usuarios"],
  });
}

// ----- logs de auditoria -----

export function useListarLogs(filtros: FiltrosLogsAdmin = {}) {
  const query = montarQuery({ page: 1, size: 30, ...filtros });
  return useFetch<ListaLogsResponse>(`/api/admin/logs?${query}`);
}

export function useListarAcoesLog() {
  return useFetch<ListaAcoesResponse>("/api/admin/logs/acoes");
}

// ----- monitoramento: erros -----

export function useListarErros(filtros: FiltrosErros = {}) {
  const query = montarQuery({ page: 1, size: 20, ...filtros });
  return useFetch<ListaErrosResponse>(`/api/admin/monitoramento/erros?${query}`);
}

export function useBuscarErro(id: string | null) {
  return useFetch<BuscarErroResponse>(id ? `/api/admin/monitoramento/erros/${id}` : null);
}

export function useAtualizarStatusErro() {
  return useMutation<AtualizarErroResponse, AtualizarErroBody>({
    method: "PATCH",
    invalidar: ["/api/admin/monitoramento/erros"],
  });
}

// ----- monitoramento: desempenho -----

export function useDesempenho(filtros: FiltrosDesempenho = {}) {
  const query = montarQuery(filtros);
  return useFetch<DesempenhoResponse>(
    query ? `/api/admin/monitoramento/desempenho?${query}` : "/api/admin/monitoramento/desempenho",
  );
}
