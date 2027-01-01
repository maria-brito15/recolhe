// types/api.ts

import type { ResultadoPrevisao } from "@/lib/ai/previsao-ia";
import type { RotaColetaResponse } from "@/services/rota.service";
import type {
  Estabelecimento,
  Instituicao,
  Excedente,
  Match,
  MetricasImpacto,
  TipoEstabelecimento,
  TipoInstituicao,
  EventoWebhook,
  WebhookSubscription,
  WebhookEntrega,
  NotificacaoEmail,
  PreferenciaNotificacao,
  StatusNotificacaoEmail,
} from "./domain";

export type {
  Estabelecimento,
  Instituicao,
  Excedente,
  Match,
  MetricasImpacto,
  WebhookSubscription,
  WebhookEntrega,
  NotificacaoEmail,
  PreferenciaNotificacao,
};



export interface ListaEstabelecimentosResponse {
  estabelecimentos: Estabelecimento[];
}

export interface BuscarEstabelecimentoResponse {
  estabelecimento: Estabelecimento;
}

export interface CriarEstabelecimentoBody {
  nome: string;
  tipo: TipoEstabelecimento;
  latitude: number;
  longitude: number;
}

export interface CriarEstabelecimentoResponse {
  estabelecimento: Estabelecimento;
}

export interface AtualizarEstabelecimentoBody {
  nome?: string;
  tipo?: TipoEstabelecimento;
  latitude?: number;
  longitude?: number;
}

export interface AtualizarEstabelecimentoResponse {
  estabelecimento: Estabelecimento;
}



export interface ListaInstituicoesResponse {
  instituicoes: (Instituicao & { distanciaKm?: number })[];
  page: number;
  size: number;
  total: number;
}

export interface FiltrosInstituicoes {
  tipo?: TipoInstituicao;
  busca?: string;
  capacidadeMin?: number;
  capacidadeMax?: number;
  latitude?: number;
  longitude?: number;
  raioKm?: number;
  ordenarPor?: "nome" | "capacidadeKg" | "criadoEm" | "distancia";
  ordem?: "asc" | "desc";
  page?: number;
  size?: number;
}

export interface BuscarInstituicaoResponse {
  instituicao: Instituicao;
}

export interface CriarInstituicaoBody {
  nome: string;
  tipo: TipoInstituicao;
  latitude: number;
  longitude: number;
  capacidadeKg?: number;
}

export interface CriarInstituicaoResponse {
  instituicao: Instituicao;
}

export interface AtualizarInstituicaoBody {
  nome?: string;
  tipo?: TipoInstituicao;
  latitude?: number;
  longitude?: number;
  capacidadeKg?: number;
}

export interface AtualizarInstituicaoResponse {
  instituicao: Instituicao;
}



export interface ListaExcedentesResponse {
  excedentes: (Excedente & { distanciaKm?: number | null })[];
  page: number;
  size: number;
  total: number;
}

export interface FiltrosExcedentes {
  status?: "DISPONIVEL" | "RESERVADO" | "COLETADO" | "EXPIRADO";
  estabelecimentoId?: string;
  tipoEstabelecimento?: TipoEstabelecimento;
  tipoAlimento?: string;
  busca?: string;
  quantidadeMin?: number;
  quantidadeMax?: number;
  previstoDe?: string;
  previstoAte?: string;
  latitude?: number;
  longitude?: number;
  raioKm?: number;
  ordenarPor?: "previstoPara" | "quantidadeKg" | "criadoEm" | "distancia";
  ordem?: "asc" | "desc";
  page?: number;
  size?: number;
}

export interface BuscarExcedenteResponse {
  excedente: Excedente;
}

export interface CriarExcedenteBody {
  estabelecimentoId: string;
  tipoAlimento: string;
  quantidadeKg: number;
  previstoPara: string; 
}

export interface CriarExcedenteResponse {
  excedente: Excedente;
}

export interface AtualizarExcedenteBody {
  tipoAlimento?: string;
  quantidadeKg?: number;
  previstoPara?: string;
  status?: "DISPONIVEL" | "RESERVADO" | "COLETADO" | "EXPIRADO";
}

export interface AtualizarExcedenteResponse {
  excedente: Excedente;
}



export interface CriarMatchBody {
  excedenteId: string;
  raioKm?: number;
}

export interface CriarMatchResponse {
  matches: Match[];
}

export interface ListaMatchesResponse {
  matches: Match[];
  page: number;
  size: number;
  total: number;
}

export interface FiltrosMatches {
  status?:
    "FILA" | "PENDENTE" | "CONFIRMADO" | "CONCLUIDO" | "CANCELADO" | "EXPIRADO";
  excedenteId?: string;
  instituicaoId?: string;
  tipoInstituicao?: TipoInstituicao;
  busca?: string;
  dataDe?: string;
  dataAte?: string;
  ordenarPor?: "criadoEm" | "distanciaKm" | "expiraEm";
  ordem?: "asc" | "desc";
  page?: number;
  size?: number;
}

export interface AtualizarMatchBody {
  status: "CONFIRMADO" | "CONCLUIDO" | "CANCELADO";
}

export interface AtualizarMatchResponse {
  match: Match;
}



export interface MetricsResponse {
  metrics: MetricasImpacto;
}



export interface ListaWebhooksResponse {
  webhooks: WebhookSubscription[];
  page: number;
  size: number;
  total: number;
}

export interface FiltrosWebhooks {
  ativo?: boolean;
  evento?: EventoWebhook;
  busca?: string;
  ordenarPor?: "criadoEm" | "nome";
  ordem?: "asc" | "desc";
  page?: number;
  size?: number;
}

export interface BuscarWebhookResponse {
  webhook: WebhookSubscription;
}

export interface CriarWebhookBody {
  nome: string;
  url: string;
  eventos: EventoWebhook[];
  ativo?: boolean;
}

export interface CriarWebhookResponse {
  webhook: WebhookSubscription & { segredo: string };
}

export interface AtualizarWebhookBody {
  nome?: string;
  url?: string;
  eventos?: EventoWebhook[];
  ativo?: boolean;
  regenerarSegredo?: boolean;
}

export interface AtualizarWebhookResponse {
  webhook: WebhookSubscription & { segredo?: string };
}

export interface ListaEntregasWebhookResponse {
  entregas: WebhookEntrega[];
  page: number;
  size: number;
  total: number;
}

export interface FiltrosEntregasWebhook {
  status?: "SUCESSO" | "FALHA" | "PENDENTE";
  evento?: EventoWebhook;
  page?: number;
  size?: number;
}

export interface TestarWebhookResponse {
  entrega: WebhookEntrega;
}

export interface ReenviarEntregaWebhookResponse {
  entrega: WebhookEntrega;
}



export interface ListaNotificacoesEmailResponse {
  notificacoes: NotificacaoEmail[];
  page: number;
  size: number;
  total: number;
}

export interface FiltrosNotificacoesEmail {
  status?: StatusNotificacaoEmail;
  evento?: EventoWebhook;
  usuarioId?: string;
  page?: number;
  size?: number;
}

export interface BuscarNotificacaoEmailResponse {
  notificacao: NotificacaoEmail;
}

export interface ReenviarNotificacaoEmailResponse {
  notificacao: NotificacaoEmail;
}

export interface ObterPreferenciaNotificacaoResponse {
  preferencia: PreferenciaNotificacao;
}

export interface AtualizarPreferenciaNotificacaoBody {
  eventos: EventoWebhook[];
}

export interface AtualizarPreferenciaNotificacaoResponse {
  preferencia: PreferenciaNotificacao;
}



export interface OkResponse {
  ok: boolean;
}

export interface RotaResponse {
  rota: RotaColetaResponse;
}

export interface PrevisaoBody {
  nomeEstabelecimento: string;
  tipoEstabelecimento: TipoEstabelecimento;
  tipoAlimento: string;
  historicoVendasKg: number[];
  estoqueAtualKg: number;
}

export interface PrevisaoResponse {
  previsao: ResultadoPrevisao;
}
