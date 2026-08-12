// types/admin.ts

import type { EventoWebhook } from "./domain";

export type RoleUsuario = "ADMIN" | "ESTABELECIMENTO" | "INSTITUICAO";

export interface UsuarioAdmin {
  id: string;
  nome: string;
  email: string;
  role: RoleUsuario;
  criadoEm: string;
  atualizadoEm: string;
  estabelecimentoId: string | null;
  instituicaoId: string | null;
  estabelecimento?: { id: string; nome: string; tipo: string } | null;
  instituicao?: { id: string; nome: string; tipo: string } | null;
}

export interface ListaUsuariosResponse {
  usuarios: UsuarioAdmin[];
  page: number;
  size: number;
  total: number;
}

export interface FiltrosUsuariosAdmin {
  page?: number;
  size?: number;
  busca?: string;
  role?: RoleUsuario;
}

export interface CriarUsuarioAdminBody {
  nome: string;
  email: string;
  senha: string;
  role: RoleUsuario;
  estabelecimento?: {
    nome: string;
    tipo: "FEIRA" | "MERCADO" | "PRODUTOR";
    latitude: number;
    longitude: number;
  };
  instituicao?: {
    nome: string;
    tipo: "ONG" | "BANCO_DE_ALIMENTOS" | "COZINHA_SOLIDARIA";
    latitude: number;
    longitude: number;
    capacidadeKg?: number;
  };
}

export interface CriarUsuarioAdminResponse {
  usuario: UsuarioAdmin;
}

export interface AtualizarUsuarioAdminBody {
  nome?: string;
  email?: string;
  senha?: string;
  role?: RoleUsuario;
  estabelecimentoId?: string;
  instituicaoId?: string;
}

export interface AtualizarUsuarioAdminResponse {
  usuario: UsuarioAdmin;
}

export interface BuscarUsuarioAdminResponse {
  usuario: UsuarioAdmin;
}

// ----- Logs de auditoria -----

export interface LogAuditoria {
  id: string;
  usuarioId: string | null;
  usuario?: { id: string; nome: string; email: string } | null;
  acao: string;
  detalhes: string | null;
  ip: string | null;
  userAgent: string | null;
  criadoEm: string;
}

export interface ListaLogsResponse {
  logs: LogAuditoria[];
  page: number;
  size: number;
  total: number;
}

export interface FiltrosLogsAdmin {
  usuarioId?: string;
  acao?: string;
  dataDe?: string;
  dataAte?: string;
  page?: number;
  size?: number;
}

export interface ListaAcoesResponse {
  acoes: string[];
}

// ----- Métricas globais admin -----

export interface SerieKgDia {
  data: string;
  kg: number;
}

export interface TopEstabelecimento {
  estabelecimentoId: string;
  nome: string;
  totalKgOfertado: number;
}

export interface TopInstituicao {
  instituicaoId: string;
  nome: string;
  totalMatchesConcluidos: number;
}

export interface MetricasGlobaisAdmin {
  totalUsuarios: number;
  totalEstabelecimentos: number;
  totalInstituicoes: number;
  totalExcedentes: number;
  totalMatches: number;
  totalMatchesConcluidos: number;
  totalKgRecuperados: number;
  usuariosPorRole: Record<string, number>;
  excedentesPorStatus: Record<string, number>;
  matchesPorStatus: Record<string, number>;
  novosUsuarios7d: number;
  novosExcedentes7d: number;
  serieKgPorDia: SerieKgDia[];
  topEstabelecimentos: TopEstabelecimento[];
  topInstituicoes: TopInstituicao[];
  geradoEm: string;
}

export interface MetricasGlobaisResponse {
  metricas: MetricasGlobaisAdmin;
}

export interface DashboardAdminResponse {
  metricas: MetricasGlobaisAdmin;
  logsRecentes: LogAuditoria[];
}

// ----- Monitoramento de erros -----

export type NivelErro = "WARN" | "ERROR" | "FATAL";
export type StatusErroSistema = "ABERTO" | "RESOLVIDO" | "IGNORADO";

export interface ErroSistema {
  id: string;
  hash: string;
  nivel: NivelErro;
  contexto: string;
  mensagem: string;
  stack: string | null;
  metadata: string | null;
  status: StatusErroSistema;
  ocorrencias: number;
  primeiraOcorrenciaEm: string;
  ultimaOcorrenciaEm: string;
}

export interface ListaErrosResponse {
  erros: ErroSistema[];
  page: number;
  size: number;
  total: number;
}

export interface FiltrosErros {
  status?: StatusErroSistema;
  nivel?: NivelErro;
  contexto?: string;
  ordenarPor?: "ultimaOcorrenciaEm" | "primeiraOcorrenciaEm" | "ocorrencias";
  ordem?: "asc" | "desc";
  page?: number;
  size?: number;
}

export interface BuscarErroResponse {
  erro: ErroSistema;
}

export interface AtualizarErroBody {
  status: StatusErroSistema;
}

export interface AtualizarErroResponse {
  erro: ErroSistema;
}

// ----- Monitoramento de desempenho -----

export interface ResumoDesempenhoRota {
  rota: string;
  metodo: string;
  totalRequisicoes: number;
  totalErros: number;
  somaDuracaoMs: number;
  duracaoMaximaMs: number;
  duracaoMediaMs: number;
  taxaErro: number;
}

export interface BucketMetricaRota {
  id: string;
  rota: string;
  metodo: string;
  janelaHora: string;
  totalRequisicoes: number;
  totalErros: number;
  somaDuracaoMs: number;
  duracaoMaximaMs: number;
}

export interface DesempenhoResponse {
  resumo: ResumoDesempenhoRota[];
  buckets: BucketMetricaRota[];
}

export interface FiltrosDesempenho {
  rota?: string;
  metodo?: string;
  desde?: string;
  ate?: string;
}

// ----- Webhooks (admin) — reaproveita tipos de domain/api já existentes -----

export type { EventoWebhook };
