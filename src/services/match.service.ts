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
import { estimarFatoresAmbientais } from "@/lib/ai/metricas-ambientais";
import { depoisDaResposta } from "@/lib/http/depois-da-resposta";

/** Só o necessário para notificar. Nunca `usuario: true`: traria o hash da senha junto. */
const CONTATO = { select: { id: true, nome: true, email: true } } as const;

const RELACOES_COM_CONTATO = {
  excedente: { include: { estabelecimento: { include: { usuario: CONTATO } } } },
  instituicao: { include: { usuario: CONTATO } },
} as const;

type MatchComContatos = Prisma.MatchGetPayload<{
  include: typeof RELACOES_COM_CONTATO;
}>;

/** Remove os contatos antes de o match sair do serviço: a API não expõe e-mail de terceiros. */
function semContatos({ excedente, instituicao, ...match }: MatchComContatos) {
  const { usuario: _contatoInstituicao, ...dadosInstituicao } = instituicao;
  const { usuario: _contatoDoador, ...estabelecimento } = excedente.estabelecimento;

  return {
    ...match,
    excedente: { ...excedente, estabelecimento },
    instituicao: dadosInstituicao,
  };
}

type EventoMatch =
  | "MATCH_CRIADO"
  | "MATCH_CONFIRMADO"
  | "MATCH_CONCLUIDO"
  | "MATCH_CANCELADO"
  | "MATCH_EXPIRADO";

/** E-mail e webhook de um evento. Chamar só depois do commit: uma transação desfeita não avisa ninguém. */
function anunciar(evento: EventoMatch, match: MatchComContatos): void {
  depoisDaResposta(async () => {
    // Quem precisa saber da confirmação é o doador; dos demais eventos, a instituição.
    const destino =
      evento === "MATCH_CONFIRMADO" ? match.excedente.estabelecimento : match.instituicao;

    await Promise.all([
      dispararEventoWebhook(evento, payloadMatchWebhook(match)),
      destino.usuario &&
        enviarNotificacaoMatch(
          evento,
          {
            usuarioId: destino.usuario.id,
            email: destino.usuario.email,
            nome: destino.nome,
          },
          {
            ...payloadNotificacaoMatch(match),
            destinatarioNome: destino.nome,
            matchId: match.id,
            ...(evento === "MATCH_CRIADO" && { prazoHoras: PRAZO_EXPIRACAO_HORAS }),
          },
        ),
    ]);
  });
}

function payloadNotificacaoMatch(match: MatchComContatos) {
  return {
    tipoAlimento: match.excedente.tipoAlimento,
    quantidadeKg: match.excedente.quantidadeKg,
    estabelecimentoNome: match.excedente.estabelecimento.nome,
  };
}

function payloadMatchWebhook(match: MatchComContatos) {
  return {
    matchId: match.id,
    excedenteId: match.excedenteId,
    instituicaoId: match.instituicaoId,
    instituicaoNome: match.instituicao.nome,
    status: match.status,
    distanciaKm: match.distanciaKm,
    posicao: match.posicao,
    tipoAlimento: match.excedente.tipoAlimento,
    quantidadeKg: match.excedente.quantidadeKg,
    estabelecimentoNome: match.excedente.estabelecimento.nome,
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
  excluirInstituicaoId?: string,
) {
  const raio = raioKm ?? RAIO_PADRAO;

  const excedente = await prisma.excedente.findUnique({
    where: { id: excedenteId },
    include: { estabelecimento: true },
  });

  if (!excedente || !excedente.estabelecimento) {
    throw new Error("Excedente ou estabelecimento não encontrado");
  }

  if (excedente.status === "EXPIRADO" || excedente.status === "COLETADO") {
    throw new MatchConflitoError(
      "Este excedente já foi encerrado; não é possível convidar instituições.",
    );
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

  const instituicoes = await prisma.instituicao.findMany({
    where: {
      id: {
        notIn: [...instituicoesJaEmAndamento, ...(excluirInstituicaoId ? [excluirInstituicaoId] : [])],
      },
    },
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

  // Os candidatos foram escolhidos fora da transação (há chamada de rede). Com a linha do
  // excedente travada, confere de novo: outra chamada pode ter convidado alguém nesse meio tempo.
  const matchesCompletos = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM excedentes WHERE id = ${excedenteId} FOR UPDATE`;

    const existentes = await tx.match.findMany({
      where: {
        excedenteId,
        status: { in: ["FILA", "PENDENTE", "CONFIRMADO", "CONCLUIDO"] },
      },
      select: { instituicaoId: true, status: true },
    });
    if (existentes.some((m) => m.status === "CONFIRMADO" || m.status === "CONCLUIDO")) {
      throw new MatchConflitoError(
        "Este excedente já possui uma instituição confirmada; não é possível gerar novos matches.",
      );
    }

    const jaConvidadas = new Set(existentes.map((m) => m.instituicaoId));
    const novos = candidatos.filter((c) => !jaConvidadas.has(c.instituicao.id));
    const vagas = Math.max(
      0,
      LIMITE_CANDIDATOS_ATIVOS -
        existentes.filter((m) => m.status === "PENDENTE").length,
    );

    const criados = await tx.match.createManyAndReturn({
      data: novos.map((candidato, indice) => ({
        excedenteId,
        instituicaoId: candidato.instituicao.id,
        distanciaKm: candidato.distanciaKm,
        status: indice < vagas ? ("PENDENTE" as const) : ("FILA" as const),
        posicao: existentes.length + indice + 1,
        expiraEm: indice < vagas ? expiraEm : null,
      })),
      select: { id: true },
    });

    return tx.match.findMany({
      where: { id: { in: criados.map((m) => m.id) } },
      include: RELACOES_COM_CONTATO,
      orderBy: { posicao: "asc" },
    });
  });

  await invalidarChave(chaveExcedente(excedenteId));
  await invalidarCache("MATCHES");

  // Quem ficou na fila só é avisado quando chegar a sua vez.
  for (const match of matchesCompletos) {
    if (match.status === "PENDENTE") anunciar("MATCH_CRIADO", match);
  }

  if (usuarioId) {
    await registrarLog(
      usuarioId,
      "GERAR_MATCHES",
      { excedenteId, quantidadeMatches: matchesCompletos.length },
      ip,
      userAgent,
    );
  }

  return matchesCompletos.map(semContatos);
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

  
  const alvo = await prisma.match.findUnique({
    where: { id },
    select: { excedente: { select: { tipoAlimento: true, quantidadeKg: true } } },
  });
  if (!alvo) throw new MatchNaoEncontradoError();

  // Pode consultar a IA, então fica fora da transação.
  const { tipoAlimento, quantidadeKg } = alvo.excedente;
  const fatores = await estimarFatoresAmbientais(tipoAlimento);

  const match = await prisma.$transaction(async (tx) => {
    const atualizacao = await tx.match.updateMany({
      where: { id, status: "CONFIRMADO" },
      data: {
        status,
        aguaVirtualLitro: quantidadeKg * fatores.aguaVirtualLitroPorKg,
        co2EvitadoKg: quantidadeKg * fatores.co2KgPorKg,
        areaAgricolaM2: quantidadeKg * fatores.areaAgricolaM2PorKg,
      },
    });
    if (atualizacao.count === 0) {
      throw new MatchConflitoError(
        "Só é possível concluir um match que esteja confirmado.",
      );
    }

    const concluido = await tx.match.findUniqueOrThrow({
      where: { id },
      include: RELACOES_COM_CONTATO,
    });
    await tx.excedente.update({
      where: { id: concluido.excedenteId },
      data: { status: "COLETADO" },
    });
    return concluido;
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

  anunciar("MATCH_CONCLUIDO", match);

  return semContatos(match);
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
      include: RELACOES_COM_CONTATO,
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

  anunciar("MATCH_CONFIRMADO", resultado);

  return semContatos(resultado);
}

async function cancelarMatch(
  id: string,
  usuarioId: string,
  ip?: string,
  userAgent?: string,
) {
  const { cancelado: resultado, promovido, eraReserva } = await prisma.$transaction(async (tx) => {
    const referencia = await tx.match.findUnique({
      where: { id },
      select: { excedenteId: true },
    });
    if (!referencia) throw new MatchNaoEncontradoError();

    // Lê o status só depois de travar: antes disso ele pode mudar sob os nossos pés.
    await tx.$queryRaw`SELECT id FROM excedentes WHERE id = ${referencia.excedenteId} FOR UPDATE`;
    const match = await tx.match.findUniqueOrThrow({ where: { id } });

    if (match.status === "CONCLUIDO" || match.status === "CANCELADO") {
      throw new MatchConflitoError(
        `Este match já está ${match.status === "CONCLUIDO" ? "concluído" : "cancelado"}.`,
      );
    }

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
      include: RELACOES_COM_CONTATO,
    });

    const eraReserva = match.status === "CONFIRMADO";
    if (eraReserva) {
      await tx.excedente.update({
        where: { id: match.excedenteId },
        data: { status: "DISPONIVEL" },
      });
    }

    const promovido =
      eraReserva || match.status === "PENDENTE"
        ? await promoverProximaDaFila(tx, match.excedenteId, new Date())
        : null;

    return { cancelado, promovido, eraReserva };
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

  anunciar("MATCH_CANCELADO", resultado);
  if (promovido) anunciar("MATCH_CRIADO", promovido);

  // A confirmação tinha encerrado os outros convites. Sem refazê-los, o alimento voltaria a ficar
  // disponível sem ninguém avisado. Quem acabou de desistir fica de fora.
  if (eraReserva && !promovido) {
    try {
      await gerarMatches(
        resultado.excedenteId,
        undefined,
        usuarioId,
        ip,
        userAgent,
        resultado.instituicaoId,
      );
    } catch (erro) {
      // O cancelamento já valeu; o doador ainda pode buscar instituições pela tela.
      console.error("[match.service][cancelarMatch] falha ao refazer convites:", erro);
    }
  }

  return semContatos(resultado);
}

async function promoverProximaDaFila(
  tx: Prisma.TransactionClient,
  excedenteId: string,
  agora: Date,
): Promise<MatchComContatos | null> {
  const proxima = await tx.match.findFirst({
    where: { excedenteId, status: "FILA" },
    orderBy: { posicao: "asc" },
    select: { id: true },
  });
  if (!proxima) return null;

  return tx.match.update({
    where: { id: proxima.id },
    data: { status: "PENDENTE", expiraEm: calcularExpiracao(agora) },
    include: RELACOES_COM_CONTATO,
  });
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
  let promovido: MatchComContatos | null = null;

  const resultado = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM excedentes WHERE id = ${excedenteId} FOR UPDATE`;

    const expirado = await tx.match.updateMany({
      where: { id, status: "PENDENTE" },
      data: { status: "EXPIRADO" },
    });

    if (expirado.count === 0) {
      return { excedenteId, matchId: id, acao: "ja_resolvido" as const };
    }

    promovido = await promoverProximaDaFila(tx, excedenteId, agora);
    if (promovido) {
      return {
        excedenteId,
        matchId: id,
        acao: "promoveu_proxima" as const,
        proximoMatchId: promovido.id,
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
      include: RELACOES_COM_CONTATO,
    });
    if (matchExpirado) anunciar("MATCH_EXPIRADO", matchExpirado);
    if (promovido) anunciar("MATCH_CRIADO", promovido);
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
