// services/instituicao.service.ts

import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import {
  comCache,
  invalidarCache,
  invalidarChave,
  chaveInstituicoes,
  chaveInstituicao,
  TTL,
} from "@/lib/cache";
import { serializarFiltros } from "@/lib/schemas/filtros";
import { calcularDistanciaKm, calcularBoundingBox } from "@/lib/geo";
import type {
  InstituicaoInput,
  AtualizarInstituicaoInput,
  FiltrarInstituicoesInput,
} from "@/lib/schemas/instituicao";
import { registrarLog } from "./log.service";

function ordenarPorCampo<T extends Record<string, unknown>>(
  itens: T[],
  campo: string,
  ordem: "asc" | "desc",
): T[] {
  const fator = ordem === "asc" ? 1 : -1;
  return [...itens].sort((a, b) => {
    const va = a[campo];
    const vb = b[campo];
    if (va == null && vb == null) return 0;
    if (va == null) return 1;
    if (vb == null) return -1;
    if (va instanceof Date && vb instanceof Date) {
      return (va.getTime() - vb.getTime()) * fator;
    }
    if (typeof va === "number" && typeof vb === "number") {
      return (va - vb) * fator;
    }
    return String(va).localeCompare(String(vb)) * fator;
  });
}

export async function listarInstituicoes(filtros: FiltrarInstituicoesInput) {
  const {
    page,
    size,
    tipo,
    busca,
    capacidadeMin,
    capacidadeMax,
    latitude,
    longitude,
    raioKm,
    ordenarPor,
    ordem,
  } = filtros;

  const chave = chaveInstituicoes(serializarFiltros(filtros));

  return comCache(chave, TTL.LISTA_INSTITUICOES, async () => {
    const usaProximidade = latitude != null && longitude != null;
    const bbox = usaProximidade
      ? calcularBoundingBox(latitude!, longitude!, raioKm ?? 50)
      : null;

    const where: Prisma.InstituicaoWhereInput = {
      ...(tipo && { tipo }),
      ...(busca && { nome: { contains: busca, mode: "insensitive" } }),
      ...((capacidadeMin != null || capacidadeMax != null) && {
        capacidadeKg: {
          ...(capacidadeMin != null && { gte: capacidadeMin }),
          ...(capacidadeMax != null && { lte: capacidadeMax }),
        },
      }),
      ...(bbox && {
        latitude: { gte: bbox.latMin, lte: bbox.latMax },
        longitude: { gte: bbox.lonMin, lte: bbox.lonMax },
      }),
    };

    if (usaProximidade) {
      const candidatas = await prisma.instituicao.findMany({ where });
      const comDistancia = candidatas
        .map((instituicao) => ({
          ...instituicao,
          distanciaKm: Number(
            calcularDistanciaKm(
              latitude!,
              longitude!,
              instituicao.latitude,
              instituicao.longitude,
            ).toFixed(2),
          ),
        }))
        .filter((i) => raioKm == null || i.distanciaKm <= raioKm);

      const ordenadas = ordenarPorCampo(comDistancia, ordenarPor, ordem);
      const total = ordenadas.length;
      const instituicoes = ordenadas.slice(
        (page - 1) * size,
        (page - 1) * size + size,
      );

      return { instituicoes, page, size, total };
    }

    const campoOrdenacao = ordenarPor === "distancia" ? "criadoEm" : ordenarPor;

    const [instituicoes, total] = await Promise.all([
      prisma.instituicao.findMany({
        where,
        skip: (page - 1) * size,
        take: size,
        orderBy: { [campoOrdenacao]: ordem },
      }),
      prisma.instituicao.count({ where }),
    ]);

    return { instituicoes, page, size, total };
  });
}

export async function criarInstituicao(
  data: InstituicaoInput,
  usuarioId: string,
  ip?: string,
  userAgent?: string,
) {
  const instituicao = await prisma.instituicao.create({ data });
  await invalidarCache("INSTITUICOES");

  await registrarLog(
    usuarioId,
    "CRIAR_INSTITUICAO",
    { instituicaoId: instituicao.id, nome: instituicao.nome },
    ip,
    userAgent,
  );

  return instituicao;
}

export async function buscarInstituicao(id: string) {
  return comCache(chaveInstituicao(id), TTL.ITEM, () =>
    prisma.instituicao.findUnique({ where: { id } }),
  );
}

export async function atualizarInstituicao(
  id: string,
  data: AtualizarInstituicaoInput,
  usuarioId: string,
  ip?: string,
  userAgent?: string,
) {
  const instituicao = await prisma.instituicao.update({ where: { id }, data });

  await Promise.all([
    invalidarChave(chaveInstituicao(id)),
    invalidarCache("INSTITUICOES"),
  ]);

  await registrarLog(
    usuarioId,
    "ATUALIZAR_INSTITUICAO",
    { instituicaoId: id, alteracoes: data },
    ip,
    userAgent,
  );

  return instituicao;
}

export async function deletarInstituicao(
  id: string,
  usuarioId: string,
  ip?: string,
  userAgent?: string,
) {
  await prisma.instituicao.delete({ where: { id } });
  await Promise.all([
    invalidarChave(chaveInstituicao(id)),
    invalidarCache("INSTITUICOES"),
  ]);

  await registrarLog(
    usuarioId,
    "DELETAR_INSTITUICAO",
    { instituicaoId: id },
    ip,
    userAgent,
  );
}
