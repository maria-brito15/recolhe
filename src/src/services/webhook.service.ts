// services/webhook.service.ts

import type { EventoWebhook, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import {
  comCache,
  invalidarCache,
  invalidarChave,
  chaveWebhooks,
  chaveWebhook,
  TTL,
} from "@/lib/cache";
import { serializarFiltros } from "@/lib/schemas/filtros";
import type {
  CriarWebhookInput,
  AtualizarWebhookInput,
  FiltrarWebhooksInput,
  FiltrarEntregasWebhookInput,
} from "@/lib/schemas/webhook";
import {
  gerarSegredoWebhook,
  enviarWebhook,
  calcularProximaTentativa,
  MAX_TENTATIVAS_WEBHOOK,
} from "@/lib/webhooks";
import { garantirUrlPublica, UrlWebhookBloqueadaError } from "@/lib/http/ssrf-guard";
import { registrarLog } from "./log.service";

export { UrlWebhookBloqueadaError };

export class WebhookNaoEncontradoError extends Error {
  constructor() {
    super("Webhook não encontrado");
    this.name = "WebhookNaoEncontradoError";
  }
}

export async function listarWebhooks(filtros: FiltrarWebhooksInput) {
  const { page, size, ativo, evento, busca, ordenarPor, ordem } = filtros;

  const chave = chaveWebhooks(serializarFiltros(filtros));

  return comCache(chave, TTL.LISTA_WEBHOOKS, async () => {
    const where: Prisma.WebhookSubscriptionWhereInput = {
      ...(ativo != null && { ativo }),
      ...(evento && { eventos: { has: evento } }),
      ...(busca && {
        OR: [
          { nome: { contains: busca, mode: "insensitive" } },
          { url: { contains: busca, mode: "insensitive" } },
        ],
      }),
    };

    const [webhooks, total] = await Promise.all([
      prisma.webhookSubscription.findMany({
        where,
        skip: (page - 1) * size,
        take: size,
        orderBy: { [ordenarPor]: ordem },
      }),
      prisma.webhookSubscription.count({ where }),
    ]);

    return {
      webhooks: webhooks.map(ocultarSegredo),
      page,
      size,
      total,
    };
  });
}

export async function buscarWebhook(id: string) {
  const webhook = await comCache(chaveWebhook(id), TTL.ITEM, async () =>
    prisma.webhookSubscription.findUnique({ where: { id } }),
  );
  return webhook ? ocultarSegredo(webhook) : null;
}

export async function criarWebhook(
  data: CriarWebhookInput,
  usuarioId: string,
  ip?: string,
  userAgent?: string,
) {
  await garantirUrlPublica(data.url);

  const segredo = gerarSegredoWebhook();

  const webhook = await prisma.webhookSubscription.create({
    data: {
      nome: data.nome,
      url: data.url,
      eventos: data.eventos,
      ativo: data.ativo,
      segredo,
      criadoPorId: usuarioId,
    },
  });

  await invalidarCache("WEBHOOKS");

  await registrarLog(
    usuarioId,
    "CRIAR_WEBHOOK",
    { webhookId: webhook.id, url: webhook.url, eventos: webhook.eventos },
    ip,
    userAgent,
  );

  return { ...ocultarSegredo(webhook), segredo };
}

export async function atualizarWebhook(
  id: string,
  data: AtualizarWebhookInput,
  usuarioId: string,
  ip?: string,
  userAgent?: string,
) {
  const existente = await prisma.webhookSubscription.findUnique({
    where: { id },
  });
  if (!existente) throw new WebhookNaoEncontradoError();

  if (data.url) {
    await garantirUrlPublica(data.url);
  }

  const { regenerarSegredo, ...resto } = data;
  const novoSegredo = regenerarSegredo ? gerarSegredoWebhook() : undefined;

  const webhook = await prisma.webhookSubscription.update({
    where: { id },
    data: {
      ...resto,
      ...(novoSegredo && { segredo: novoSegredo }),
    },
  });

  await Promise.all([
    invalidarChave(chaveWebhook(id)),
    invalidarCache("WEBHOOKS"),
  ]);

  await registrarLog(
    usuarioId,
    "ATUALIZAR_WEBHOOK",
    {
      webhookId: id,
      alteracoes: { ...resto, segredoRegenerado: Boolean(novoSegredo) },
    },
    ip,
    userAgent,
  );

  return novoSegredo
    ? { ...ocultarSegredo(webhook), segredo: novoSegredo }
    : ocultarSegredo(webhook);
}

export async function deletarWebhook(
  id: string,
  usuarioId: string,
  ip?: string,
  userAgent?: string,
) {
  const existente = await prisma.webhookSubscription.findUnique({
    where: { id },
  });
  if (!existente) throw new WebhookNaoEncontradoError();

  await prisma.webhookSubscription.delete({ where: { id } });

  await Promise.all([
    invalidarChave(chaveWebhook(id)),
    invalidarCache("WEBHOOKS"),
  ]);

  await registrarLog(
    usuarioId,
    "DELETAR_WEBHOOK",
    { webhookId: id, url: existente.url },
    ip,
    userAgent,
  );
}

function ocultarSegredo<T extends { segredo: string }>(
  webhook: T,
): Omit<T, "segredo"> & { segredoMascarado: string } {
  const { segredo, ...resto } = webhook;
  return {
    ...resto,
    segredoMascarado: `${segredo.slice(0, 10)}${"•".repeat(8)}`,
  };
}

export interface PayloadEventoWebhook {
  evento: EventoWebhook;
  ocorridoEm: string;
  dados: Record<string, unknown>;
}

export async function dispararEventoWebhook(
  evento: EventoWebhook,
  dados: Record<string, unknown>,
): Promise<void> {
  try {
    const inscricoes = await prisma.webhookSubscription.findMany({
      where: { ativo: true, eventos: { has: evento } },
    });

    if (inscricoes.length === 0) return;

    const payload: PayloadEventoWebhook = {
      evento,
      ocorridoEm: new Date().toISOString(),
      dados,
    };
    const corpo = JSON.stringify(payload);

    await Promise.all(
      inscricoes.map((inscricao) =>
        entregarParaInscricao(
          inscricao.id,
          inscricao.url,
          inscricao.segredo,
          evento,
          corpo,
        ),
      ),
    );
  } catch (erro) {
    console.error(
      `[webhook.service][dispararEventoWebhook] falha ao processar evento ${evento}:`,
      erro,
    );
  }
}

async function entregarParaInscricao(
  subscriptionId: string,
  url: string,
  segredo: string,
  evento: EventoWebhook,
  corpo: string,
): Promise<void> {
  const entrega = await prisma.webhookEntrega.create({
    data: {
      subscriptionId,
      evento,
      payload: corpo,
      status: "PENDENTE",
    },
  });

  await tentarEntrega(entrega.id, url, segredo, corpo);
}

async function tentarEntrega(
  entregaId: string,
  url: string,
  segredo: string,
  corpo: string,
): Promise<void> {
  try {
    await garantirUrlPublica(url);
  } catch (erro) {
    // Revalidamos aqui (não só no cadastro) porque o DNS pode ter mudado
    // entre o momento em que o webhook foi criado e agora — um hostname
    // público pode ter passado a resolver para um IP interno (DNS
    // rebinding). Se isso acontecer, tratamos como falha de entrega
    // definitiva (sem novas tentativas), não como erro interno.
    const mensagem = erro instanceof Error ? erro.message : "URL bloqueada";
    await prisma.webhookEntrega.update({
      where: { id: entregaId },
      data: {
        status: "FALHA",
        tentativas: { increment: 1 },
        erro: mensagem,
        proximaTentativaEm: null,
      },
    });
    return;
  }

  const resultado = await enviarWebhook(url, corpo, segredo, entregaId);
  const entregaAtual = await prisma.webhookEntrega.findUniqueOrThrow({
    where: { id: entregaId },
  });
  const tentativas = entregaAtual.tentativas + 1;

  if (resultado.sucesso) {
    await prisma.webhookEntrega.update({
      where: { id: entregaId },
      data: {
        status: "SUCESSO",
        tentativas,
        statusHttp: resultado.statusHttp,
        respostaCorpo: resultado.corpoResposta,
        erro: null,
        proximaTentativaEm: null,
        entregueEm: new Date(),
      },
    });
    return;
  }

  const esgotouTentativas = tentativas >= MAX_TENTATIVAS_WEBHOOK;
  await prisma.webhookEntrega.update({
    where: { id: entregaId },
    data: {
      status: "FALHA",
      tentativas,
      statusHttp: resultado.statusHttp,
      respostaCorpo: resultado.corpoResposta,
      erro: resultado.erro,
      proximaTentativaEm: esgotouTentativas
        ? null
        : calcularProximaTentativa(tentativas),
    },
  });
}

export async function processarReentregasWebhook(agora: Date = new Date()) {
  const pendentes = await prisma.webhookEntrega.findMany({
    where: {
      status: "FALHA",
      proximaTentativaEm: { lte: agora },
    },
    include: { subscription: true },
  });

  const resultados = [];
  for (const entrega of pendentes) {
    if (!entrega.subscription.ativo) {
      await prisma.webhookEntrega.update({
        where: { id: entrega.id },
        data: { status: "FALHA", proximaTentativaEm: null },
      });
      resultados.push({
        entregaId: entrega.id,
        acao: "inscricao_inativa" as const,
      });
      continue;
    }

    await tentarEntrega(
      entrega.id,
      entrega.subscription.url,
      entrega.subscription.segredo,
      entrega.payload,
    );
    resultados.push({ entregaId: entrega.id, acao: "reenviado" as const });
  }

  return resultados;
}

export async function listarEntregasWebhook(
  subscriptionId: string,
  filtros: FiltrarEntregasWebhookInput,
) {
  const { page, size, status, evento } = filtros;

  const existente = await prisma.webhookSubscription.findUnique({
    where: { id: subscriptionId },
    select: { id: true },
  });
  if (!existente) throw new WebhookNaoEncontradoError();

  const where: Prisma.WebhookEntregaWhereInput = {
    subscriptionId,
    ...(status && { status }),
    ...(evento && { evento }),
  };

  const [entregas, total] = await Promise.all([
    prisma.webhookEntrega.findMany({
      where,
      skip: (page - 1) * size,
      take: size,
      orderBy: { criadoEm: "desc" },
    }),
    prisma.webhookEntrega.count({ where }),
  ]);

  return { entregas, page, size, total };
}

export async function testarWebhook(id: string) {
  const webhook = await prisma.webhookSubscription.findUnique({
    where: { id },
  });
  if (!webhook) throw new WebhookNaoEncontradoError();

  const payload: PayloadEventoWebhook = {
    evento: "EXCEDENTE_CRIADO",
    ocorridoEm: new Date().toISOString(),
    dados: { teste: true, mensagem: "Ping de teste do ReColhe" },
  };
  const corpo = JSON.stringify(payload);

  const entrega = await prisma.webhookEntrega.create({
    data: {
      subscriptionId: id,
      evento: payload.evento,
      payload: corpo,
      status: "PENDENTE",
    },
  });

  await tentarEntrega(entrega.id, webhook.url, webhook.segredo, corpo);

  return prisma.webhookEntrega.findUniqueOrThrow({ where: { id: entrega.id } });
}

export async function reenviarEntregaWebhook(entregaId: string) {
  const entrega = await prisma.webhookEntrega.findUnique({
    where: { id: entregaId },
    include: { subscription: true },
  });
  if (!entrega) throw new WebhookNaoEncontradoError();

  await tentarEntrega(
    entrega.id,
    entrega.subscription.url,
    entrega.subscription.segredo,
    entrega.payload,
  );

  return prisma.webhookEntrega.findUniqueOrThrow({ where: { id: entregaId } });
}
