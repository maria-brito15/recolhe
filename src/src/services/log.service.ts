// services/log.service.ts

import { prisma } from "@/lib/db";
import type { FiltrosLogsInput } from "@/lib/schemas/admin";
import type { Prisma } from "@prisma/client";

export async function registrarLog(
  usuarioId: string | null,
  acao: string,
  detalhes?: Record<string, unknown>,
  ip?: string,
  userAgent?: string,
) {
  await prisma.log.create({
    data: {
      usuarioId,
      acao,
      detalhes: detalhes ? JSON.stringify(detalhes) : undefined,
      ip,
      userAgent,
    },
  });
}

export async function listarLogs(filtros: FiltrosLogsInput) {
  const { usuarioId, acao, dataDe, dataAte, page, size } = filtros;

  const where: Prisma.LogWhereInput = {};
  if (usuarioId) where.usuarioId = usuarioId;
  if (acao) where.acao = { contains: acao, mode: "insensitive" };
  if (dataDe || dataAte) {
    where.criadoEm = {};
    if (dataDe) where.criadoEm.gte = new Date(dataDe);
    if (dataAte) where.criadoEm.lte = new Date(dataAte);
  }

  const [logs, total] = await Promise.all([
    prisma.log.findMany({
      where,
      include: { usuario: { select: { id: true, nome: true, email: true } } },
      skip: (page - 1) * size,
      take: size,
      orderBy: { criadoEm: "desc" },
    }),
    prisma.log.count({ where }),
  ]);

  return { logs, page, size, total };
}

export async function listarAcoesDistintas(): Promise<string[]> {
  const registros = await prisma.log.findMany({
    distinct: ["acao"],
    select: { acao: true },
    orderBy: { acao: "asc" },
  });
  return registros.map((r) => r.acao);
}
