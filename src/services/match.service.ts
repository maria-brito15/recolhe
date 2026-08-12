// services/match.service.ts
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import {
  comCache,
  invalidarCache,
  invalidarChave,
  chaveExcedente,
  chaveMatches,
  chaveMetricasGlobaisAdmin,
  TTL,
} from "@/lib/cache";
import { serializarFiltros } from "@/lib/schemas/filtros";
import { encontrarCandidatos, refinarComDistanciaReal } from "@/lib/matching";
import type { Instituicao } from "@/types/domain";
import type { FiltrarMatchesInput } from "@/lib/schemas/match";
import { enviarNotificacaoMatch } from "./notificacao-email.service";
import { registrarLog } from "./log.service";
import { dispararEventoWebhook } from "./webhook.service";

function payloadNotificacaoMatch(match: {
  excedente?: {
    tipoAlimento: string;
    quantidadeKg: number;
    estabelecimento?: { nome: string } | null;
  } | null;
  instituicao?: { nome: string } | null;
}) {
  return {
    tipoAlimento: match.excedente?.tipoAlimento ?? "alimento",
    quantidadeKg: match.excedente?.quantidadeKg ?? 0,
    estabelecimentoNome:
      match.excedente?.estabelecimento?.nome ?? "Desconhecido",
    destinatarioNome: match.instituicao?.nome ?? "parceiro",
  };
}

function payloadMatchWebhook(match: {
  id: string;
  excedenteId: string;
  instituicaoId: string;
  status: string;
  distanciaKm: number | null;
  posicao: number | null;
  excedente?: {
    tipoAlimento: string;
    quantidadeKg: number;
    estabelecimento?: { nome: string } | null;
  } | null;
  instituicao?: { nome: string } | null;
}) {
  return {
    matchId: match.id,
    excedenteId: match.excedenteId,
    instituicaoId: match.instituicaoId,
    instituicaoNome: match.instituicao?.nome ?? null,
    status: match.status,
    distanciaKm: match.distanciaKm,
    posicao: match.posicao,
    tipoAlimento: match.excedente?.tipoAlimento ?? null,
    quantidadeKg: match.excedente?.quantidadeKg ?? null,
    estabelecimentoNome: match.excedente?.estabelecimento?.nome ?? null,
  };
}

const LIMITE_CANDIDATOS_ATIVOS = 3;
const PRAZO_EXPIRACAO_HORAS = 2;
const RAIO_PADRAO = Number(process.env.MATCH_RAIO_KM_PADRAO) || 10;

export class MatchNaoEncontradoError extends Error {
  constructor() {
    super("Match não encontrado");
    this.name = "MatchNaoEncontradoError";
  }
}

export class MatchConflitoError extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "MatchConflitoError";
  }
}

function calcularExpiracao(agora: Date): Date {
  return new Date(agora.getTime() + PRAZO_EXPIRACAO_HORAS * 60 * 60 * 1000);
}

async function calcularCargaAtualPorInstituicao(
  instituicaoIds: string[],
): Promise<Map<string, number>> {
  const matchesAbertos = await prisma.match.findMany({
    where: {
      instituicaoId: { in: instituicaoIds },
      status: { in: ["PENDENTE", "CONFIRMADO"] },
    },
    include: { excedente: true },
  });

  const carga = new Map<string, number>();
  for (const match of matchesAbertos) {
    const atual = carga.get(match.instituicaoId) ?? 0;
    carga.set(
      match.instituicaoId,
      atual + (match.excedente?.quantidadeKg ?? 0),
    );
  }
  return carga;
}

async function comCapacidadeDisponivel(
  instituicoes: Instituicao[],
): Promise<Instituicao[]> {
  const carga = await calcularCargaAtualPorInstituicao(
    instituicoes.map((i) => i.id),
  );

  return instituicoes.map((instituicao) => {
    if (instituicao.capacidadeKg == null) return instituicao;

    const cargaAtual = carga.get(instituicao.id) ?? 0;
    const capacidadeDisponivel = Math.max(
      0,
      instituicao.capacidadeKg - cargaAtual,
    );

    return { ...instituicao, capacidadeKg: capacidadeDisponivel };
  });
}

export async function gerarMatches(
  excedenteId: string,
  raioKm?: number,
  usuarioId?: string | null,
  ip?: string,
  userAgent?: string,
) {
  const raio = raioKm ?? RAIO_PADRAO;

  const excedente = await prisma.excedente.findUnique({
    where: { id: excedenteId },
    include: { estabelecimento: true },
  });

  if (!excedente || !excedente.estabelecimento) {
    throw new Error("Excedente ou estabelecimento não encontrado");
  }

  // Se o excedente já foi reservado ou coletado, o ciclo de match já
  // terminou — gerar novos candidatos não faz sentido e sobrescreveria
  // silenciosamente um fluxo já resolvido.
  const matchAtivoDefinitivo = await prisma.match.findFirst({
    where: {
      excedenteId,
      status: { in: ["CONFIRMADO", "CONCLUIDO"] },
    },
  });
  if (matchAtivoDefinitivo) {
    throw new MatchConflitoError(
      "Este excedente já possui uma instituição confirmada; não é possível gerar novos matches.",
    );
  }

  // Instituições que já têm um match em andamento (fila, pendente) para
  // este excedente não devem receber um segundo match duplicado — mesmo
  // que "Buscar instituições próximas" seja chamado mais de uma vez (a
  // criação de excedente já dispara isso automaticamente uma vez).
  const instituicoesJaEmAndamento = new Set(
    (
      await prisma.match.findMany({
        where: { excedenteId, status: { in: ["FILA", "PENDENTE"] } },
        select: { instituicaoId: true },
      })
    ).map((m) => m.instituicaoId),
  );

  const posicaoJaOcupada = instituicoesJaEmAndamento.size;

  const instituicoes = await prisma.instituicao.findMany({
    where: { id: { notIn: Array.from(instituicoesJaEmAndamento) } },
    include: { usuario: true },
  });
  const instituicoesDisponiveis = await comCapacidadeDisponivel(instituicoes);

  const candidatosPreFiltrados = encontrarCandidatos(
    {
      latitude: excedente.estabelecimento.latitude,
      longitude: excedente.estabelecimento.longitude,
      quantidadeKg: excedente.quantidadeKg,
    },
    instituicoesDisponiveis,
    raio,
  );

  const candidatos = await refinarComDistanciaReal(
    {
      latitude: excedente.estabelecimento.latitude,
      longitude: excedente.estabelecimento.longitude,
    },
    candidatosPreFiltrados,
    5,
  );

  if (candidatos.length === 0) {
    // Nada de novo para adicionar (ou porque já foram todos convidados
    // antes, ou porque ninguém no raio atende); não é um erro, apenas
    // não há matches novos a criar nesta chamada.
    return [];
  }

  const agora = new Date();
  const expiraEm = calcularExpiracao(agora);

  const pendentesAtuais = await prisma.match.count({
    where: { excedenteId, status: "PENDENTE" },
  });
  const vagasAtivasRestantes = Math.max(
    0,
    LIMITE_CANDIDATOS_ATIVOS - pendentesAtuais,
  );

  const matchesCriados = await prisma.$transaction(
    candidatos.map((candidato, indice) => {
      const posicao = posicaoJaOcupada + indice + 1;
      const ativo = indice < vagasAtivasRestantes;

      return prisma.match.create({
        data: {
          excedenteId,
          instituicaoId: candidato.instituicao.id,
          distanciaKm: candidato.distanciaKm,
          status: ativo ? "PENDENTE" : "FILA",
          posicao,
          expiraEm: ativo ? expiraEm : null,
        },
      });
    }),
  );

  const matchesIds = matchesCriados.map((m) => m.id);
  const matchesCompletos = await prisma.match.findMany({
    where: { id: { in: matchesIds } },
    include: {
      instituicao: { include: { usuario: true } },
      excedente: { include: { estabelecimento: true } },
    },
  });

  
  for (const match of matchesCompletos) {
    if (match.status === "PENDENTE" && match.instituicao?.usuario?.email) {
      void enviarNotificacaoMatch(
        "MATCH_CRIADO",
        {
          usuarioId: match.instituicao.usuario.id,
          email: match.instituicao.usuario.email,
          nome: match.instituicao.nome,
        },
        {
          ...payloadNotificacaoMatch(match),
          matchId: match.id,
          prazoHoras: PRAZO_EXPIRACAO_HORAS,
        },
      );
    }
  }

  await invalidarChave(chaveExcedente(excedenteId));
  await invalidarCache("MATCHES");

  for (const match of matchesCompletos) {
    void dispararEventoWebhook("MATCH_CRIADO", payloadMatchWebhook(match));
  }

  
  if (usuarioId) {
    await registrarLog(
      usuarioId,
      "GERAR_MATCHES",
      { excedenteId, quantidadeMatches: matchesCriados.length },
      ip,
      userAgent,
    );
  }

  return matchesCompletos;
}

export async function atualizarStatusMatch(
  id: string,
  status: "CONFIRMADO" | "CONCLUIDO" | "CANCELADO",
  usuarioId: string,
  ip?: string,
  userAgent?: string,
) {
  if (status === "CONFIRMADO")
    return confirmarMatch(id, usuarioId, ip, userAgent);
  if (status === "CANCELADO")
    return cancelarMatch(id, usuarioId, ip, userAgent);

  
  const atualizacao = await prisma.match.updateMany({
    where: { id, status: "CONFIRMADO" },
    data: { status },
  });

  if (atualizacao.count === 0) {
    const existente = await prisma.match.findUnique({ where: { id } });
    if (!existente) throw new MatchNaoEncontradoError();
    throw new MatchConflitoError(
      "Só é possível concluir um match que esteja confirmado.",
    );
  }

  const match = await prisma.match.findUniqueOrThrow({
    where: { id },
    include: {
      excedente: { include: { estabelecimento: true } },
      instituicao: { include: { usuario: true } },
    },
  });

  await prisma.excedente.update({
    where: { id: match.excedenteId },
    data: { status: "COLETADO" },
  });
  await invalidarCache("METRICS");
  await invalidarCache("EXCEDENTES");
  await invalidarCache("MATCHES");
  await invalidarChave(chaveExcedente(match.excedenteId));
  await invalidarChave(chaveMetricasGlobaisAdmin());

  await registrarLog(
    usuarioId,
    "CONCLUIR_MATCH",
    { matchId: id, excedenteId: match.excedenteId },
    ip,
    userAgent,
  );

  void dispararEventoWebhook("MATCH_CONCLUIDO", payloadMatchWebhook(match));
  if (match.instituicao?.usuario?.email) {
    void enviarNotificacaoMatch(
      "MATCH_CONCLUIDO",
      {
        usuarioId: match.instituicao.usuario.id,
        email: match.instituicao.usuario.email,
        nome: match.instituicao.nome,
      },
      { ...payloadNotificacaoMatch(match), matchId: match.id },
    );
  }

  return match;
}

async function confirmarMatch(
  id: string,
  usuarioId: string,
  ip?: string,
  userAgent?: string,
) {
  const resultado = await prisma.$transaction(async (tx) => {
    const match = await tx.match.findUnique({ where: { id } });
    if (!match) throw new MatchNaoEncontradoError();

    if (match.status !== "PENDENTE") {
      throw new MatchConflitoError(
        match.status === "CONFIRMADO"
          ? "Este match já foi confirmado."
          : "Este match não está mais disponível para confirmação (expirado, cancelado ou ainda na fila).",
      );
    }

    await tx.$queryRaw`SELECT id FROM excedentes WHERE id = ${match.excedenteId} FOR UPDATE`;

    const jaConfirmado = await tx.match.findFirst({
      where: {
        excedenteId: match.excedenteId,
        status: { in: ["CONFIRMADO", "CONCLUIDO"] },
      },
    });
    if (jaConfirmado) {
      throw new MatchConflitoError(
        "Este excedente já foi confirmado por outra instituição.",
      );
    }

    const confirmacao = await tx.match.updateMany({
      where: { id, status: "PENDENTE" },
      data: { status: "CONFIRMADO", expiraEm: null },
    });
    if (confirmacao.count === 0) {
      throw new MatchConflitoError(
        "Este match não está mais disponível para confirmação (expirado, cancelado ou ainda na fila).",
      );
    }

    const confirmado = await tx.match.findUniqueOrThrow({
      where: { id },
      include: {
        excedente: { include: { estabelecimento: { include: { usuario: true } } } },
        instituicao: true,
      },
    });

    await tx.match.updateMany({
      where: {
        excedenteId: match.excedenteId,
        id: { not: id },
        status: { in: ["FILA", "PENDENTE"] },
      },
      data: { status: "CANCELADO", expiraEm: null },
    });

    await tx.excedente.update({
      where: { id: match.excedenteId },
      data: { status: "RESERVADO" },
    });

    return confirmado;
  });

  await Promise.all([
    invalidarChave(chaveExcedente(resultado.excedenteId)),
    invalidarCache("EXCEDENTES"),
    invalidarCache("MATCHES"),
  ]);

  await registrarLog(
    usuarioId,
    "CONFIRMAR_MATCH",
    {
      matchId: id,
      excedenteId: resultado.excedenteId,
      instituicaoId: resultado.instituicaoId,
    },
    ip,
    userAgent,
  );

  void dispararEventoWebhook("MATCH_CONFIRMADO", payloadMatchWebhook(resultado));

  const usuarioEstabelecimento = resultado.excedente?.estabelecimento?.usuario;
  if (usuarioEstabelecimento?.email) {
    void enviarNotificacaoMatch(
      "MATCH_CONFIRMADO",
      {
        usuarioId: usuarioEstabelecimento.id,
        email: usuarioEstabelecimento.email,
        nome: resultado.excedente?.estabelecimento?.nome ?? "estabelecimento",
      },
      {
        ...payloadNotificacaoMatch(resultado),
        destinatarioNome:
          resultado.excedente?.estabelecimento?.nome ?? "estabelecimento",
        matchId: resultado.id,
      },
    );
  }

  return resultado;
}

async function cancelarMatch(
  id: string,
  usuarioId: string,
  ip?: string,
  userAgent?: string,
) {
  const resultado = await prisma.$transaction(async (tx) => {
    const match = await tx.match.findUnique({ where: { id } });
    if (!match) throw new MatchNaoEncontradoError();

    if (match.status === "CONCLUIDO" || match.status === "CANCELADO") {
      throw new MatchConflitoError(
        `Este match já está ${match.status === "CONCLUIDO" ? "concluído" : "cancelado"}.`,
      );
    }

    await tx.$queryRaw`SELECT id FROM excedentes WHERE id = ${match.excedenteId} FOR UPDATE`;

    const cancelamento = await tx.match.updateMany({
      where: {
        id,
        status: { in: ["FILA", "PENDENTE", "CONFIRMADO"] },
      },
      data: { status: "CANCELADO", expiraEm: null },
    });
    if (cancelamento.count === 0) {
      throw new MatchConflitoError(
        "Este match não está mais disponível para cancelamento.",
      );
    }

    const cancelado = await tx.match.findUniqueOrThrow({
      where: { id },
      include: {
        excedente: { include: { estabelecimento: true } },
        instituicao: { include: { usuario: true } },
      },
    });

    const eraOExcedenteReservado = match.status === "CONFIRMADO";
    if (eraOExcedenteReservado) {
      await promoverProximaDaFila(tx, match.excedenteId, new Date());
      await tx.excedente.update({
        where: { id: match.excedenteId },
        data: { status: "DISPONIVEL" },
      });
    } else if (match.status === "PENDENTE") {
      await promoverProximaDaFila(tx, match.excedenteId, new Date());
    }

    return cancelado;
  });

  await Promise.all([
    invalidarChave(chaveExcedente(resultado.excedenteId)),
    invalidarCache("EXCEDENTES"),
    invalidarCache("MATCHES"),
  ]);

  await registrarLog(
    usuarioId,
    "CANCELAR_MATCH",
    {
      matchId: id,
      excedenteId: resultado.excedenteId,
      instituicaoId: resultado.instituicaoId,
    },
    ip,
    userAgent,
  );

  void dispararEventoWebhook("MATCH_CANCELADO", payloadMatchWebhook(resultado));
  if (resultado.instituicao?.usuario?.email) {
    void enviarNotificacaoMatch(
      "MATCH_CANCELADO",
      {
        usuarioId: resultado.instituicao.usuario.id,
        email: resultado.instituicao.usuario.email,
        nome: resultado.instituicao.nome,
      },
      { ...payloadNotificacaoMatch(resultado), matchId: resultado.id },
    );
  }

  return resultado;
}

async function promoverProximaDaFila(
  tx: Prisma.TransactionClient,
  excedenteId: string,
  agora: Date,
): Promise<{ promovidoId: string } | null> {
  const proxima = await tx.match.findFirst({
    where: { excedenteId, status: "FILA" },
    orderBy: { posicao: "asc" },
    include: {
      instituicao: { include: { usuario: true } },
      excedente: { include: { estabelecimento: true } },
    },
  });

  if (!proxima) return null;

  const expiraEm = calcularExpiracao(agora);
  await tx.match.update({
    where: { id: proxima.id },
    data: { status: "PENDENTE", expiraEm },
  });

  if (proxima.instituicao?.usuario?.email) {
    void enviarNotificacaoMatch(
      "MATCH_CRIADO",
      {
        usuarioId: proxima.instituicao.usuario.id,
        email: proxima.instituicao.usuario.email,
        nome: proxima.instituicao.nome,
      },
      {
        ...payloadNotificacaoMatch(proxima),
        matchId: proxima.id,
        prazoHoras: PRAZO_EXPIRACAO_HORAS,
      },
    );
  }
  void dispararEventoWebhook("MATCH_CRIADO", payloadMatchWebhook(proxima));

  return { promovidoId: proxima.id };
}

export async function processarExpiracoes(agora: Date = new Date()) {
  const vencidos = await prisma.match.findMany({
    where: { status: "PENDENTE", expiraEm: { lte: agora } },
    select: { id: true, excedenteId: true },
  });

  const resultados = [];
  for (const vencido of vencidos) {
    resultados.push(await expirarMatch(vencido.id, vencido.excedenteId, agora));
  }

  if (resultados.length > 0) {
    await Promise.all([
      invalidarCache("EXCEDENTES"),
      invalidarCache("MATCHES"),
    ]);
  }

  return resultados;
}

async function expirarMatch(id: string, excedenteId: string, agora: Date) {
  const resultado = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM excedentes WHERE id = ${excedenteId} FOR UPDATE`;

    const expirado = await tx.match.updateMany({
      where: { id, status: "PENDENTE" },
      data: { status: "EXPIRADO" },
    });

    if (expirado.count === 0) {
      return { excedenteId, matchId: id, acao: "ja_resolvido" as const };
    }

    const promovido = await promoverProximaDaFila(tx, excedenteId, agora);
    if (promovido) {
      return {
        excedenteId,
        matchId: id,
        acao: "promoveu_proxima" as const,
        proximoMatchId: promovido.promovidoId,
      };
    }

    const aindaHaAtivos = await tx.match.count({
      where: { excedenteId, status: "PENDENTE" },
    });
    if (aindaHaAtivos === 0) {
      await tx.excedente.updateMany({
        where: { id: excedenteId, status: { in: ["DISPONIVEL", "RESERVADO"] } },
        data: { status: "EXPIRADO" },
      });
      return { excedenteId, matchId: id, acao: "excedente_expirado" as const };
    }

    return { excedenteId, matchId: id, acao: "sem_fila_restante" as const };
  });

  if (resultado.acao !== "ja_resolvido") {
    const matchExpirado = await prisma.match.findUnique({
      where: { id },
      include: {
        excedente: { include: { estabelecimento: true } },
        instituicao: { include: { usuario: true } },
      },
    });
    if (matchExpirado) {
      void dispararEventoWebhook(
        "MATCH_EXPIRADO",
        payloadMatchWebhook(matchExpirado),
      );
      if (matchExpirado.instituicao?.usuario?.email) {
        void enviarNotificacaoMatch(
          "MATCH_EXPIRADO",
          {
            usuarioId: matchExpirado.instituicao.usuario.id,
            email: matchExpirado.instituicao.usuario.email,
            nome: matchExpirado.instituicao.nome,
          },
          {
            ...payloadNotificacaoMatch(matchExpirado),
            matchId: matchExpirado.id,
          },
        );
      }
    }
  }

  return resultado;
}

interface EscopoListarMatches {
  instituicaoId?: string;
  estabelecimentoId?: string;
}

export async function listarMatches(
  filtros: FiltrarMatchesInput,
  escopo: EscopoListarMatches = {},
) {
  const {
    page,
    size,
    status,
    excedenteId,
    instituicaoId,
    tipoInstituicao,
    busca,
    dataDe,
    dataAte,
    ordenarPor,
    ordem,
  } = filtros;

  const instituicaoIdEfetiva = escopo.instituicaoId ?? instituicaoId;

  const chave = chaveMatches(serializarFiltros({ ...filtros, ...escopo }));

  return comCache(chave, TTL.LISTA_MATCHES, async () => {
    const where: Prisma.MatchWhereInput = {
      ...(status && { status }),
      ...(excedenteId && { excedenteId }),
      ...(instituicaoIdEfetiva && { instituicaoId: instituicaoIdEfetiva }),
      ...(tipoInstituicao && {
        instituicao: { tipo: tipoInstituicao },
      }),
      ...((dataDe || dataAte) && {
        criadoEm: {
          ...(dataDe && { gte: new Date(dataDe) }),
          ...(dataAte && { lte: new Date(dataAte) }),
        },
      }),
      ...(escopo.estabelecimentoId && {
        excedente: { estabelecimentoId: escopo.estabelecimentoId },
      }),
      ...(busca && {
        OR: [
          {
            excedente: {
              tipoAlimento: { contains: busca, mode: "insensitive" },
            },
          },
          {
            excedente: {
              estabelecimento: {
                nome: { contains: busca, mode: "insensitive" },
              },
            },
          },
          { instituicao: { nome: { contains: busca, mode: "insensitive" } } },
        ],
      }),
    };

    const [matches, total] = await Promise.all([
      prisma.match.findMany({
        where,
        include: {
          excedente: { include: { estabelecimento: true } },
          instituicao: true,
        },
        skip: (page - 1) * size,
        take: size,
        orderBy: { [ordenarPor]: ordem },
      }),
      prisma.match.count({ where }),
    ]);

    return { matches, page, size, total };
  });
}

export async function buscarMatch(id: string) {
  const match = await prisma.match.findUnique({
    where: { id },
    include: { excedente: true, instituicao: true },
  });

  const vencido =
    match?.status === "PENDENTE" &&
    match.expiraEm != null &&
    match.expiraEm <= new Date();

  if (!vencido) return match;

  await expirarMatch(match.id, match.excedenteId, new Date());

  return prisma.match.findUnique({
    where: { id },
    include: { excedente: true, instituicao: true },
  });
}
