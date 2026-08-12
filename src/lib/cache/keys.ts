// lib/cache/keys.ts

export const PREFIX = {
  ESTABELECIMENTOS: "estabelecimentos:",
  INSTITUICOES: "instituicoes:",
  EXCEDENTES: "excedentes:",
  MATCHES: "matches:",
  METRICS: "metrics:",
  ADMIN_METRICS: "admin:metrics:",
  WEBHOOKS: "webhooks:",
  NOTIFICACOES: "notificacoes:",
} as const;

export function chaveEstabelecimentos(): string {
  return `${PREFIX.ESTABELECIMENTOS}lista`;
}

export function chaveEstabelecimento(id: string): string {
  return `${PREFIX.ESTABELECIMENTOS}${id}`;
}

export function chaveInstituicoes(filtros?: string): string {
  return `${PREFIX.INSTITUICOES}lista${filtros ? `:${filtros}` : ""}`;
}

export function chaveInstituicao(id: string): string {
  return `${PREFIX.INSTITUICOES}${id}`;
}

export function chaveExcedentes(params: URLSearchParams | string): string {
  const chaveParams = typeof params === "string" ? params : params.toString();
  return `${PREFIX.EXCEDENTES}${chaveParams}`;
}

export function chaveExcedente(id: string): string {
  return `${PREFIX.EXCEDENTES}${id}`;
}

export function chaveMatches(filtros?: string): string {
  return filtros
    ? `${PREFIX.MATCHES}lista:${filtros}`
    : `${PREFIX.MATCHES}lista`;
}

export function chaveMetrics(): string {
  return `${PREFIX.METRICS}dashboard`;
}

export function chaveMetricasGlobaisAdmin(): string {
  return `${PREFIX.ADMIN_METRICS}globais`;
}

export function chaveWebhooks(filtros?: string): string {
  return filtros
    ? `${PREFIX.WEBHOOKS}lista:${filtros}`
    : `${PREFIX.WEBHOOKS}lista`;
}

export function chaveWebhook(id: string): string {
  return `${PREFIX.WEBHOOKS}${id}`;
}


export function chaveWebhooksAtivosPorEvento(): string {
  return `${PREFIX.WEBHOOKS}ativos-por-evento`;
}

export function chavePreferenciaNotificacao(usuarioId: string): string {
  return `${PREFIX.NOTIFICACOES}preferencia:${usuarioId}`;
}
