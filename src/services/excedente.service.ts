// services/excedente.service.ts

import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import {
  comCache,
  invalidarCache,
  invalidarChave,
  chaveExcedentes,
  chaveExcedente,
  TTL,
} from "@/lib/cache";
import { serializarFiltros } from "@/lib/schemas/filtros";
import { calcularDistanciaKm, calcularBoundingBox } from "@/lib/geo";
import { gerarMatches } from "./match.service";
import type {
  ExcedenteInput,
  AtualizarExcedenteInput,
  FiltrarExcedentesInput,
} from "@/lib/schemas/excedente";
import { registrarLog } from "./log.service";
import { dispararEventoWebhook } from "./webhook.service";
import { depoisDaResposta } from "@/lib/http/depois-da-resposta";

export class ExcedenteConflitoError extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "ExcedenteConflitoError";
  }
}

const RAIO_KM_MATCH_AUTOMATICO = Number(process.env.MATCH_RAIO_KM_PADRAO) || 10;

type ExcedenteComEstabelecimento = Prisma.ExcedenteGetPayload<{
  include: { estabelecimento: true };
}>;

type ExcedenteComDistancia = ExcedenteComEstabelecimento & {
  distanciaKm: number | null;
};

function construirWhereExcedentes(
  filtros: Omit<
    FiltrarExcedentesInput,
    | "page"
    | "size"
    | "ordenarPor"
    | "ordem"
    | "latitude"
    | "longitude"
    | "raioKm"
  >,
  bbox: {
    latMin: number;
    latMax: number;
    lonMin: number;
    lonMax: number;
  } | null,
): Prisma.ExcedenteWhereInput {
  const {
    status,
    estabelecimentoId,
    tipoEstabelecimento,
    tipoAlimento,
    busca,
    quantidadeMin,
    quantidadeMax,
    previstoDe,
    previstoAte,
  } = filtros;

  return {
    ...(status && { status }),
    ...(estabelecimentoId && { estabelecimentoId }),
    ...(tipoAlimento && {
      tipoAlimento: { contains: tipoAlimento, mode: "insensitive" },
    }),
    ...((quantidadeMin != null || quantidadeMax != null) && {
      quantidadeKg: {
        ...(quantidadeMin != null && { gte: quantidadeMin }),
        ...(quantidadeMax != null && { lte: quantidadeMax }),
      },
    }),
    ...((previstoDe || previstoAte) && {
      previstoPara: {
        ...(previstoDe && { gte: new Date(previstoDe) }),
        ...(previstoAte && { lte: new Date(previstoAte) }),
      },
    }),
    ...(busca && {
      OR: [
        { tipoAlimento: { contains: busca, mode: "insensitive" } },
        {
          estabelecimento: {
            nome: { contains: busca, mode: "insensitive" },
          },
        },
      ],
    }),
    ...((tipoEstabelecimento || bbox) && {
      estabelecimento: {
        ...(tipoEstabelecimento && { tipo: tipoEstabelecimento }),
        ...(bbox && {
          latitude: { gte: bbox.latMin, lte: bbox.latMax },
          longitude: { gte: bbox.lonMin, lte: bbox.lonMax },
        }),
      },
    }),
  };
}

function anexarDistancia(
  excedentes: ExcedenteComEstabelecimento[],
  latitude: number,
  longitude: number,
): ExcedenteComDistancia[] {
  return excedentes.map((excedente) => ({
    ...excedente,
    distanciaKm: excedente.estabelecimento
      ? Number(
          calcularDistanciaKm(
            latitude,
            longitude,
            excedente.estabelecimento.latitude,
            excedente.estabelecimento.longitude,
          ).toFixed(2),
        )
      : null,
  }));
}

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

export async function listarExcedentes(filtros: FiltrarExcedentesInput) {
  const {
    page,
    size,
    latitude,
    longitude,
    raioKm,
    ordenarPor,
    ordem,
    ...resto
  } = filtros;

  const chave = chaveExcedentes(serializarFiltros(filtros));

  return comCache(chave, TTL.LISTA_EXCEDENTES, async () => {
    const usaProximidade = latitude != null && longitude != null;
    const bbox = usaProximidade
      ? calcularBoundingBox(
          latitude!,
          longitude!,
          raioKm ?? RAIO_KM_MATCH_AUTOMATICO,
        )
      : null;

    const where = construirWhereExcedentes(resto, bbox);

    if (usaProximidade) {
      const candidatos = await prisma.excedente.findMany({
        where,
        include: { estabelecimento: true },
      });

      const comDistancia = anexarDistancia(
        candidatos,
        latitude!,
        longitude!,
      ).filter((e) => raioKm == null || (e.distanciaKm ?? Infinity) <= raioKm);

      const ordenados = ordenarPorCampo(comDistancia, ordenarPor, ordem);
      const total = ordenados.length;
      const excedentes = ordenados.slice(
        (page - 1) * size,
        (page - 1) * size + size,
      );

      return { excedentes, page, size, total };
    }

    const campoOrdenacao =
      ordenarPor === "distancia" ? "previstoPara" : ordenarPor;

    const [excedentes, total] = await Promise.all([
      prisma.excedente.findMany({
        where,
        include: { estabelecimento: true },
        skip: (page - 1) * size,
        take: size,
        orderBy: { [campoOrdenacao]: ordem },
      }),
      prisma.excedente.count({ where }),
    ]);

    return { excedentes, page, size, total };
  });
}

export async function criarExcedente(
  data: ExcedenteInput,
  usuarioId: string,
  ip?: string,
  userAgent?: string,
) {
  const excedente = await prisma.excedente.create({
    data: {
      ...data,
      previstoPara: new Date(data.previstoPara),
      status: "DISPONIVEL",
    },
    include: { estabelecimento: true },
  });

  await invalidarCache("EXCEDENTES");

  let matches: Awaited<ReturnType<typeof gerarMatches>> = [];
  try {
    matches = await gerarMatches(
      excedente.id,
      RAIO_KM_MATCH_AUTOMATICO,
      usuarioId,
      ip,
      userAgent,
    );
  } catch (erro) {
    console.error(
      "[excedente.service][criarExcedente] falha ao gerar matches automaticamente:",
      erro,
    );
  }

  await registrarLog(
    usuarioId,
    "CRIAR_EXCEDENTE",
    {
      excedenteId: excedente.id,
      estabelecimentoId: excedente.estabelecimentoId,
      quantidadeKg: excedente.quantidadeKg,
    },
    ip,
    userAgent,
  );

  const evento = {
    excedenteId: excedente.id,
    estabelecimentoId: excedente.estabelecimentoId,
    estabelecimentoNome: excedente.estabelecimento?.nome ?? null,
    tipoAlimento: excedente.tipoAlimento,
    quantidadeKg: excedente.quantidadeKg,
    previstoPara: excedente.previstoPara.toISOString(),
    status: excedente.status,
    quantidadeMatchesGerados: matches.length,
  };
  depoisDaResposta(() => dispararEventoWebhook("EXCEDENTE_CRIADO", evento));

  return { ...excedente, matches };
}

export async function buscarExcedente(id: string) {
  return comCache(chaveExcedente(id), TTL.ITEM, () =>
    prisma.excedente.findUnique({
      where: { id },
      include: {
        estabelecimento: true,
        matches: { include: { instituicao: true } },
      },
    }),
  );
}

export async function atualizarExcedente(
  id: string,
  data: AtualizarExcedenteInput,
  usuarioId: string,
  ip?: string,
  userAgent?: string,
) {
  // Depois da reserva, a instituição já conta com o que foi anunciado.
  const editavel = await prisma.excedente.updateMany({
    where: { id, status: "DISPONIVEL" },
    data: {
      ...data,
      ...(data.previstoPara && { previstoPara: new Date(data.previstoPara) }),
    },
  });
  if (editavel.count === 0) {
    throw new ExcedenteConflitoError(
      "Só é possível editar um excedente que ainda está disponível.",
    );
  }

  const excedente = await prisma.excedente.findUniqueOrThrow({
    where: { id },
    include: { estabelecimento: true },
  });

  await Promise.all([
    invalidarChave(chaveExcedente(id)),
    invalidarCache("EXCEDENTES"),
  ]);

  await registrarLog(
    usuarioId,
    "ATUALIZAR_EXCEDENTE",
    { excedenteId: id, alteracoes: data },
    ip,
    userAgent,
  );

  return excedente;
}

export async function deletarExcedente(
  id: string,
  usuarioId: string,
  ip?: string,
  userAgent?: string,
) {
  await prisma.excedente.delete({ where: { id } });
  await Promise.all([
    invalidarChave(chaveExcedente(id)),
    invalidarCache("EXCEDENTES"),
  ]);

  await registrarLog(
    usuarioId,
    "DELETAR_EXCEDENTE",
    { excedenteId: id },
    ip,
    userAgent,
  );
}
