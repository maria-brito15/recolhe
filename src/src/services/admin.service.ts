// services/admin.service.ts

import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import type {
  CriarUsuarioAdminInput,
  AtualizarUsuarioAdminInput,
  FiltrosUsuariosInput,
} from "@/lib/schemas/admin";
import type { Prisma } from "@prisma/client";
import {
  comCache,
  chaveMetricasGlobaisAdmin,
  invalidarChave,
  TTL,
} from "@/lib/cache";

const SALT_ROUNDS = 12;

export async function listarUsuarios(filtros: FiltrosUsuariosInput) {
  const { page, size, busca, role } = filtros;
  const where: Prisma.UsuarioWhereInput = {
    ...(role && { role }),
    ...(busca && {
      OR: [
        { nome: { contains: busca, mode: "insensitive" as const } },
        { email: { contains: busca, mode: "insensitive" as const } },
      ],
    }),
  };

  const [usuarios, total] = await Promise.all([
    prisma.usuario.findMany({
      where,
      include: { estabelecimento: true, instituicao: true },
      skip: (page - 1) * size,
      take: size,
      orderBy: { criadoEm: "desc" },
    }),
    prisma.usuario.count({ where }),
  ]);

  return {
    usuarios: usuarios.map(({ senhaHash, ...rest }) => rest),
    page,
    size,
    total,
  };
}

export async function criarUsuario(data: CriarUsuarioAdminInput) {
  const { estabelecimento, instituicao, senha, ...rest } = data;

  const existente = await prisma.usuario.findUnique({
    where: { email: rest.email },
  });
  if (existente) throw new Error("Este email já está cadastrado.");

  const senhaHash = await bcrypt.hash(senha, SALT_ROUNDS);

  let estabelecimentoId: string | undefined;
  let instituicaoId: string | undefined;

  if (data.role === "ESTABELECIMENTO") {
    if (!estabelecimento)
      throw new Error("Dados do estabelecimento são obrigatórios.");
    const created = await prisma.estabelecimento.create({
      data: estabelecimento,
    });
    estabelecimentoId = created.id;
  } else if (data.role === "INSTITUICAO") {
    if (!instituicao) throw new Error("Dados da instituição são obrigatórios.");
    const created = await prisma.instituicao.create({ data: instituicao });
    instituicaoId = created.id;
  }

  const usuario = await prisma.usuario.create({
    data: {
      ...rest,
      senhaHash,
      role: data.role,
      estabelecimentoId,
      instituicaoId,
    },
  });

  await invalidarChave(chaveMetricasGlobaisAdmin());

  
  const { senhaHash: _senhaHash, ...usuarioSemSenha } = usuario;
  return usuarioSemSenha;
}

export async function atualizarUsuario(
  id: string,
  data: AtualizarUsuarioAdminInput,
) {
  const { senha, ...rest } = data;

  const updateData: Prisma.UsuarioUpdateInput = { ...rest };
  if (senha) {
    updateData.senhaHash = await bcrypt.hash(senha, SALT_ROUNDS);
  }

  const usuario = await prisma.usuario.update({
    where: { id },
    data: updateData,
    include: { estabelecimento: true, instituicao: true },
  });

  
  const { senhaHash: _senhaHash, ...usuarioSemSenha } = usuario;
  return usuarioSemSenha;
}

export async function deletarUsuario(id: string) {
  await prisma.usuario.delete({ where: { id } });
  await invalidarChave(chaveMetricasGlobaisAdmin());
}

export async function obterMetricasGlobais() {
  return comCache(chaveMetricasGlobaisAdmin(), TTL.ADMIN_METRICS, async () => {
    const agora = new Date();
    const trintaDiasAtras = new Date(agora.getTime() - 30 * 24 * 60 * 60 * 1000);
    const seteDiasAtras = new Date(agora.getTime() - 7 * 24 * 60 * 60 * 1000);

    const [
      totalUsuarios,
      totalEstabelecimentos,
      totalInstituicoes,
      totalExcedentes,
      totalMatches,
      totalMatchesConcluidos,
      usuariosPorRoleRaw,
      excedentesPorStatusRaw,
      matchesPorStatusRaw,
      novosUsuarios7d,
      novosExcedentes7d,
      matchesConcluidos30d,
      matchesConcluidos,
    ] = await Promise.all([
      prisma.usuario.count(),
      prisma.estabelecimento.count(),
      prisma.instituicao.count(),
      prisma.excedente.count(),
      prisma.match.count(),
      prisma.match.count({ where: { status: "CONCLUIDO" } }),
      prisma.usuario.groupBy({ by: ["role"], _count: { _all: true } }),
      prisma.excedente.groupBy({ by: ["status"], _count: { _all: true } }),
      prisma.match.groupBy({ by: ["status"], _count: { _all: true } }),
      prisma.usuario.count({ where: { criadoEm: { gte: seteDiasAtras } } }),
      prisma.excedente.count({ where: { criadoEm: { gte: seteDiasAtras } } }),
      prisma.match.findMany({
        where: { status: "CONCLUIDO", criadoEm: { gte: trintaDiasAtras } },
        select: {
          criadoEm: true,
          excedente: { select: { quantidadeKg: true } },
        },
      }),
      prisma.match.findMany({
        where: { status: "CONCLUIDO" },
        select: { excedente: { select: { quantidadeKg: true } } },
      }),
    ]);

    const totalKgRecuperados = matchesConcluidos.reduce(
      (acc, m) => acc + (m.excedente?.quantidadeKg || 0),
      0,
    );

    const usuariosPorRole = Object.fromEntries(
      usuariosPorRoleRaw.map((r) => [r.role, r._count._all]),
    ) as Record<string, number>;

    const excedentesPorStatus = Object.fromEntries(
      excedentesPorStatusRaw.map((r) => [r.status, r._count._all]),
    ) as Record<string, number>;

    const matchesPorStatus = Object.fromEntries(
      matchesPorStatusRaw.map((r) => [r.status, r._count._all]),
    ) as Record<string, number>;

    
    const serieDiaria = new Map<string, number>();
    for (const match of matchesConcluidos30d) {
      const dia = match.criadoEm.toISOString().slice(0, 10);
      const kg = match.excedente?.quantidadeKg || 0;
      serieDiaria.set(dia, (serieDiaria.get(dia) || 0) + kg);
    }
    const serieKgPorDia = Array.from(serieDiaria.entries())
      .map(([data, kg]) => ({ data, kg }))
      .sort((a, b) => a.data.localeCompare(b.data));

    
    const [topEstabelecimentosRaw, topInstituicoesRaw] = await Promise.all([
      prisma.excedente.groupBy({
        by: ["estabelecimentoId"],
        _sum: { quantidadeKg: true },
        orderBy: { _sum: { quantidadeKg: "desc" } },
        take: 5,
      }),
      prisma.match.groupBy({
        by: ["instituicaoId"],
        where: { status: "CONCLUIDO" },
        _count: { _all: true },
        orderBy: { _count: { instituicaoId: "desc" } },
        take: 5,
      }),
    ]);

    const [estabelecimentosNomes, instituicoesNomes] = await Promise.all([
      prisma.estabelecimento.findMany({
        where: { id: { in: topEstabelecimentosRaw.map((e) => e.estabelecimentoId) } },
        select: { id: true, nome: true },
      }),
      prisma.instituicao.findMany({
        where: { id: { in: topInstituicoesRaw.map((i) => i.instituicaoId) } },
        select: { id: true, nome: true },
      }),
    ]);

    const topEstabelecimentos = topEstabelecimentosRaw.map((e) => ({
      estabelecimentoId: e.estabelecimentoId,
      nome:
        estabelecimentosNomes.find((n) => n.id === e.estabelecimentoId)?.nome ??
        "Desconhecido",
      totalKgOfertado: e._sum.quantidadeKg || 0,
    }));

    const topInstituicoes = topInstituicoesRaw.map((i) => ({
      instituicaoId: i.instituicaoId,
      nome:
        instituicoesNomes.find((n) => n.id === i.instituicaoId)?.nome ??
        "Desconhecido",
      totalMatchesConcluidos: i._count._all,
    }));

    return {
      
      totalUsuarios,
      totalEstabelecimentos,
      totalInstituicoes,
      totalExcedentes,
      totalMatches,
      totalMatchesConcluidos,
      totalKgRecuperados,

      
      usuariosPorRole,
      excedentesPorStatus,
      matchesPorStatus,
      novosUsuarios7d,
      novosExcedentes7d,
      serieKgPorDia,
      topEstabelecimentos,
      topInstituicoes,
      geradoEm: agora.toISOString(),
    };
  });
}
