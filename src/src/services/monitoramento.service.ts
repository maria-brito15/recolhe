// services/monitoramento.service.ts

import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import type {
  FiltrarErrosInput,
  AtualizarErroInput,
  FiltrarDesempenhoInput,
} from "@/lib/schemas/monitoramento";
import { registrarLog } from "./log.service";

export class ErroSistemaNaoEncontradoError extends Error {
  constructor() {
    super("Erro não encontrado");
    this.name = "ErroSistemaNaoEncontradoError";
  }
}

export async function listarErros(filtros: FiltrarErrosInput) {
  const { page, size, status, nivel, contexto, ordenarPor, ordem } = filtros;

  const where: Prisma.ErroSistemaWhereInput = {
    ...(status && { status }),
    ...(nivel && { nivel }),
    ...(contexto && { contexto: { contains: contexto, mode: "insensitive" } }),
  };

  const [erros, total] = await Promise.all([
    prisma.erroSistema.findMany({
      where,
      skip: (page - 1) * size,
      take: size,
      orderBy: { [ordenarPor]: ordem },
    }),
    prisma.erroSistema.count({ where }),
  ]);

  return { erros, page, size, total };
}

export async function buscarErro(id: string) {
  return prisma.erroSistema.findUnique({ where: { id } });
}

export async function atualizarStatusErro(
  id: string,
  data: AtualizarErroInput,
  usuarioId: string,
  ip?: string,
  userAgent?: string,
) {
  const existente = await prisma.erroSistema.findUnique({ where: { id } });
  if (!existente) throw new ErroSistemaNaoEncontradoError();

  const erro = await prisma.erroSistema.update({
    where: { id },
    data: { status: data.status },
  });

  await registrarLog(
    usuarioId,
    "ATUALIZAR_STATUS_ERRO",
    { erroId: id, contexto: existente.contexto, novoStatus: data.status },
    ip,
    userAgent,
  );

  return erro;
}

export async function obterDesempenho(filtros: FiltrarDesempenhoInput) {
  const { rota, metodo, desde, ate } = filtros;

  const where: Prisma.MetricaRotaWhereInput = {
    ...(rota && { rota }),
    ...(metodo && { metodo }),
    ...((desde || ate) && {
      janelaHora: {
        ...(desde && { gte: new Date(desde) }),
        ...(ate && { lte: new Date(ate) }),
      },
    }),
  };

  const buckets = await prisma.metricaRota.findMany({
    where,
    orderBy: { janelaHora: "desc" },
  });

  const porRota = new Map<
    string,
    {
      rota: string;
      metodo: string;
      totalRequisicoes: number;
      totalErros: number;
      somaDuracaoMs: number;
      duracaoMaximaMs: number;
    }
  >();

  for (const bucket of buckets) {
    const chave = `${bucket.rota}::${bucket.metodo}`;
    const atual = porRota.get(chave) ?? {
      rota: bucket.rota,
      metodo: bucket.metodo,
      totalRequisicoes: 0,
      totalErros: 0,
      somaDuracaoMs: 0,
      duracaoMaximaMs: 0,
    };

    atual.totalRequisicoes += bucket.totalRequisicoes;
    atual.totalErros += bucket.totalErros;
    atual.somaDuracaoMs += bucket.somaDuracaoMs;
    atual.duracaoMaximaMs = Math.max(atual.duracaoMaximaMs, bucket.duracaoMaximaMs);

    porRota.set(chave, atual);
  }

  const resumo = Array.from(porRota.values())
    .map((item) => ({
      ...item,
      duracaoMediaMs:
        item.totalRequisicoes > 0
          ? Math.round((item.somaDuracaoMs / item.totalRequisicoes) * 100) / 100
          : 0,
      taxaErro:
        item.totalRequisicoes > 0
          ? Math.round((item.totalErros / item.totalRequisicoes) * 10000) / 10000
          : 0,
    }))
    .sort((a, b) => b.totalRequisicoes - a.totalRequisicoes);

  return { resumo, buckets };
}

export async function limparDadosMonitoramento(
  retencaoDesempenhoDias = 30,
  retencaoErrosResolvidosDias = 90,
) {
  const limiteDesempenho = new Date();
  limiteDesempenho.setDate(limiteDesempenho.getDate() - retencaoDesempenhoDias);

  const limiteErros = new Date();
  limiteErros.setDate(limiteErros.getDate() - retencaoErrosResolvidosDias);

  const [desempenho, erros] = await Promise.all([
    prisma.metricaRota.deleteMany({
      where: { janelaHora: { lt: limiteDesempenho } },
    }),
    prisma.erroSistema.deleteMany({
      where: {
        status: { in: ["RESOLVIDO", "IGNORADO"] },
        ultimaOcorrenciaEm: { lt: limiteErros },
      },
    }),
  ]);

  return {
    desempenhoRemovidos: desempenho.count,
    errosRemovidos: erros.count,
  };
}
