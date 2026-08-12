// types/domain.ts

export type TipoEstabelecimento = "FEIRA" | "MERCADO" | "PRODUTOR";
export type TipoInstituicao =
  "ONG" | "BANCO_DE_ALIMENTOS" | "COZINHA_SOLIDARIA";
export type StatusExcedente =
  "DISPONIVEL" | "RESERVADO" | "COLETADO" | "EXPIRADO";
export type StatusMatch =
  "FILA" | "PENDENTE" | "CONFIRMADO" | "CONCLUIDO" | "CANCELADO" | "EXPIRADO";

export interface Estabelecimento {
  id: string;
  nome: string;
  tipo: TipoEstabelecimento;
  latitude: number;
  longitude: number;
  criadoEm: Date;
  excedentes?: Excedente[];
}

export interface Instituicao {
  id: string;
  nome: string;
  tipo: TipoInstituicao;
  latitude: number;
  longitude: number;
  capacidadeKg: number | null;
  criadoEm: Date;
}

export interface Excedente {
  id: string;
  estabelecimentoId: string;
  tipoAlimento: string;
  quantidadeKg: number;
  previstoPara: Date;
  status: StatusExcedente;
  criadoEm: Date;
  estabelecimento?: Estabelecimento;
  matches?: Match[];
}

export interface Match {
  id: string;
  excedenteId: string;
  instituicaoId: string;
  distanciaKm?: number | null;
  status: StatusMatch;
  posicao?: number | null;
  expiraEm?: Date | null;
  criadoEm: Date;
  excedente?: Excedente;
  instituicao?: Instituicao;
  aguaVirtualLitro?: number | null;
  co2EvitadoKg?: number | null;
  areaAgricolaM2?: number | null;
}

export interface MetricasImpacto {
  totalKgRecuperados: number;
  totalPessoasBeneficiadas: number;
  totalCo2EvitadoKg: number;
  totalMatchesConcluidos: number;
  totalAguaVirtualLitro: number;
  totalAreaAgricolaM2: number;
}

export type EventoWebhook =
  | "EXCEDENTE_CRIADO"
  | "MATCH_CRIADO"
  | "MATCH_CONFIRMADO"
  | "MATCH_CONCLUIDO"
  | "MATCH_CANCELADO"
  | "MATCH_EXPIRADO";

export type StatusEntregaWebhook = "SUCESSO" | "FALHA" | "PENDENTE";

export interface WebhookSubscription {
  id: string;
  nome: string;
  url: string;
  eventos: EventoWebhook[];
  ativo: boolean;
  criadoPorId: string | null;
  criadoEm: Date;
  atualizadoEm: Date;
  
  
  segredoMascarado: string;
}

export interface WebhookEntrega {
  id: string;
  subscriptionId: string;
  evento: EventoWebhook;
  payload: string;
  status: StatusEntregaWebhook;
  tentativas: number;
  statusHttp: number | null;
  respostaCorpo: string | null;
  erro: string | null;
  proximaTentativaEm: Date | null;
  criadoEm: Date;
  entregueEm: Date | null;
}

export type StatusNotificacaoEmail = "SUCESSO" | "FALHA" | "PENDENTE";

export interface NotificacaoEmail {
  id: string;
  usuarioId: string | null;
  destinatarioEmail: string;
  evento: EventoWebhook;
  assunto: string;
  payload: string;
  status: StatusNotificacaoEmail;
  tentativas: number;
  erro: string | null;
  proximaTentativaEm: Date | null;
  criadoEm: Date;
  enviadaEm: Date | null;
}

export interface PreferenciaNotificacao {
  id?: string;
  usuarioId: string;
  eventos: EventoWebhook[];
  criadoEm?: Date;
  atualizadoEm?: Date;
}
