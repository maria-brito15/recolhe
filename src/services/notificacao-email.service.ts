// services/notificacao-email.service.ts
import type { EventoWebhook, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { comCache, invalidarChave, chavePreferenciaNotificacao, TTL } from "@/lib/cache";
import {
  enviarEmail,
  calcularProximaTentativaEmail,
  MAX_TENTATIVAS_EMAIL,
} from "@/lib/email";
import {
  templateMatchPendente,
  templateMatchConfirmado,
  templateMatchConcluido,
  templateMatchCancelado,
  templateMatchExpirado,
  type DadosTemplateMatch,
  type TemplateEmail,
} from "@/lib/email-templates";
import { EVENTOS_EMAIL } from "@/lib/schemas/webhook";
import type {
  AtualizarPreferenciaNotificacaoInput,
  FiltrarNotificacoesEmailInput,
} from "@/lib/schemas/notificacao";

export class NotificacaoNaoEncontradaError extends Error {
  constructor() {
    super("Notificação não encontrada");
    this.name = "NotificacaoNaoEncontradaError";
  }
}

const TEMPLATES_POR_EVENTO: Partial<
  Record<EventoWebhook, (dados: DadosTemplateMatch) => TemplateEmail>
> = {
  MATCH_CRIADO: templateMatchPendente,
  MATCH_CONFIRMADO: templateMatchConfirmado,
  MATCH_CONCLUIDO: templateMatchConcluido,
  MATCH_CANCELADO: templateMatchCancelado,
  MATCH_EXPIRADO: templateMatchExpirado,
};

export async function usuarioAceitaEvento(
  usuarioId: string,
  evento: EventoWebhook,
): Promise<boolean> {
  const preferencia = await comCache(
    chavePreferenciaNotificacao(usuarioId),
    TTL.PREFERENCIA_NOTIFICACAO,
    () =>
      prisma.preferenciaNotificacao.findUnique({
        where: { usuarioId },
      }),
  );

  if (!preferencia) return true;
  return preferencia.eventos.includes(evento);
}

export async function obterPreferenciaNotificacao(usuarioId: string) {
  const preferencia = await prisma.preferenciaNotificacao.findUnique({
    where: { usuarioId },
  });
  
  // Sem registro, usuarioAceitaEvento aceita tudo: a tela precisa mostrar o mesmo.
  return preferencia ?? { usuarioId, eventos: [...EVENTOS_EMAIL] as EventoWebhook[] };
}

export async function atualizarPreferenciaNotificacao(
  usuarioId: string,
  data: AtualizarPreferenciaNotificacaoInput,
) {
  const preferencia = await prisma.preferenciaNotificacao.upsert({
    where: { usuarioId },
    update: { eventos: data.eventos },
    create: { usuarioId, eventos: data.eventos },
  });

  await invalidarChave(chavePreferenciaNotificacao(usuarioId));
  return preferencia;
}

export interface DestinatarioNotificacao {
  usuarioId: string | null;
  email: string;
  nome: string;
}

export async function enviarNotificacaoMatch(
  evento: EventoWebhook,
  destinatario: DestinatarioNotificacao,
  dadosTemplate: DadosTemplateMatch,
): Promise<void> {
  try {
    if (destinatario.usuarioId) {
      const aceita = await usuarioAceitaEvento(destinatario.usuarioId, evento);
      if (!aceita) return;
    }

    const montarTemplate = TEMPLATES_POR_EVENTO[evento];
    if (!montarTemplate) return; 

    const template = montarTemplate(dadosTemplate);

    const notificacao = await prisma.notificacaoEmail.create({
      data: {
        usuarioId: destinatario.usuarioId,
        destinatarioEmail: destinatario.email,
        evento,
        assunto: template.assunto,
        payload: JSON.stringify(dadosTemplate),
        status: "PENDENTE",
      },
    });

    await tentarEnvio(notificacao.id, destinatario.email, template);
  } catch (erro) {
    console.error(
      `[notificacao-email.service][enviarNotificacaoMatch] falha ao processar evento ${evento}:`,
      erro,
    );
  }
}

async function tentarEnvio(
  notificacaoId: string,
  destinatarioEmail: string,
  template: TemplateEmail,
): Promise<void> {
  const resultado = await enviarEmail({
    destinatarioEmail,
    assunto: template.assunto,
    html: template.html,
    texto: template.texto,
  });

  const atual = await prisma.notificacaoEmail.findUniqueOrThrow({
    where: { id: notificacaoId },
  });
  const tentativas = atual.tentativas + 1;

  if (resultado.sucesso) {
    await prisma.notificacaoEmail.update({
      where: { id: notificacaoId },
      data: {
        status: "SUCESSO",
        tentativas,
        erro: null,
        proximaTentativaEm: null,
        enviadaEm: new Date(),
      },
    });
    return;
  }

  const esgotouTentativas = tentativas >= MAX_TENTATIVAS_EMAIL;
  await prisma.notificacaoEmail.update({
    where: { id: notificacaoId },
    data: {
      status: "FALHA",
      tentativas,
      erro: resultado.erro,
      proximaTentativaEm: esgotouTentativas
        ? null
        : calcularProximaTentativaEmail(tentativas),
    },
  });
}

export async function processarReentregasEmail(agora: Date = new Date()) {
  const pendentes = await prisma.notificacaoEmail.findMany({
    where: {
      status: "FALHA",
      proximaTentativaEm: { lte: agora },
    },
  });

  const resultados = [];
  for (const notificacao of pendentes) {
    const template = reconstruirTemplate(notificacao.evento, notificacao.payload);
    if (!template) {
      resultados.push({ notificacaoId: notificacao.id, acao: "sem_template" as const });
      continue;
    }

    await tentarEnvio(notificacao.id, notificacao.destinatarioEmail, template);
    resultados.push({ notificacaoId: notificacao.id, acao: "reenviado" as const });
  }

  return resultados;
}

function reconstruirTemplate(
  evento: EventoWebhook,
  payloadJson: string,
): TemplateEmail | null {
  const montarTemplate = TEMPLATES_POR_EVENTO[evento];
  if (!montarTemplate) return null;

  try {
    const dados = JSON.parse(payloadJson) as DadosTemplateMatch;
    return montarTemplate(dados);
  } catch {
    return null;
  }
}

export async function listarNotificacoesEmail(
  filtros: FiltrarNotificacoesEmailInput,
) {
  const { page, size, status, evento, usuarioId } = filtros;

  const where: Prisma.NotificacaoEmailWhereInput = {
    ...(status && { status }),
    ...(evento && { evento }),
    ...(usuarioId && { usuarioId }),
  };

  const [notificacoes, total] = await Promise.all([
    prisma.notificacaoEmail.findMany({
      where,
      skip: (page - 1) * size,
      take: size,
      orderBy: { criadoEm: "desc" },
    }),
    prisma.notificacaoEmail.count({ where }),
  ]);

  return { notificacoes, page, size, total };
}

export async function buscarNotificacaoEmail(id: string) {
  return prisma.notificacaoEmail.findUnique({ where: { id } });
}

export async function reenviarNotificacaoEmail(id: string) {
  const notificacao = await prisma.notificacaoEmail.findUnique({
    where: { id },
  });
  if (!notificacao) throw new NotificacaoNaoEncontradaError();

  const template = reconstruirTemplate(notificacao.evento, notificacao.payload);
  if (!template) throw new NotificacaoNaoEncontradaError();

  await tentarEnvio(notificacao.id, notificacao.destinatarioEmail, template);

  return prisma.notificacaoEmail.findUniqueOrThrow({ where: { id } });
}
