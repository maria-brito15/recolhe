// services/estabelecimento.service.ts

import { prisma } from "@/lib/db";
import {
  comCache,
  invalidarCache,
  invalidarChave,
  chaveEstabelecimentos,
  chaveEstabelecimento,
  TTL,
} from "@/lib/cache";
import type {
  EstabelecimentoInput,
  AtualizarEstabelecimentoInput,
} from "@/lib/schemas/estabelecimento";
import { registrarLog } from "./log.service";

export async function listarEstabelecimentos() {
  return comCache(chaveEstabelecimentos(), TTL.LISTA_ESTABELECIMENTOS, () =>
    prisma.estabelecimento.findMany({
      orderBy: { criadoEm: "desc" },
    }),
  );
}

export async function criarEstabelecimento(
  data: EstabelecimentoInput,
  usuarioId: string,
  ip?: string,
  userAgent?: string,
) {
  const estabelecimento = await prisma.estabelecimento.create({ data });
  await invalidarCache("ESTABELECIMENTOS");

  await registrarLog(
    usuarioId,
    "CRIAR_ESTABELECIMENTO",
    { estabelecimentoId: estabelecimento.id, nome: estabelecimento.nome },
    ip,
    userAgent,
  );

  return estabelecimento;
}

export async function buscarEstabelecimento(id: string) {
  return comCache(chaveEstabelecimento(id), TTL.ITEM, () =>
    prisma.estabelecimento.findUnique({
      where: { id },
      include: { excedentes: true },
    }),
  );
}

export async function atualizarEstabelecimento(
  id: string,
  data: AtualizarEstabelecimentoInput,
  usuarioId: string,
  ip?: string,
  userAgent?: string,
) {
  const estabelecimento = await prisma.estabelecimento.update({
    where: { id },
    data,
  });

  await Promise.all([
    invalidarChave(chaveEstabelecimento(id)),
    invalidarCache("ESTABELECIMENTOS"),
  ]);

  await registrarLog(
    usuarioId,
    "ATUALIZAR_ESTABELECIMENTO",
    { estabelecimentoId: id, alteracoes: data },
    ip,
    userAgent,
  );

  return estabelecimento;
}

export async function deletarEstabelecimento(
  id: string,
  usuarioId: string,
  ip?: string,
  userAgent?: string,
) {
  await prisma.estabelecimento.delete({ where: { id } });
  await Promise.all([
    invalidarChave(chaveEstabelecimento(id)),
    invalidarCache("ESTABELECIMENTOS"),
  ]);

  await registrarLog(
    usuarioId,
    "DELETAR_ESTABELECIMENTO",
    { estabelecimentoId: id },
    ip,
    userAgent,
  );
}
