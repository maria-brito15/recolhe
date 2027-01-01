import { prisma } from "@/lib/db";
import { invalidarCaches } from "@/lib/cache";

const BASE = { latitude: -19.92, longitude: -43.94 };
let contador = 0;

export async function limparBanco() {
  await prisma.$executeRaw`TRUNCATE usuarios, estabelecimentos, instituicoes, excedentes, matches, logs, webhook_subscriptions, notificacoes_email, preferencias_notificacao CASCADE`;
  await invalidarCaches(["EXCEDENTES", "MATCHES", "METRICS", "ADMIN_METRICS", "NOTIFICACOES"]);
}

export async function criarDoador() {
  const n = ++contador;
  return prisma.usuario.create({
    data: {
      nome: `Doador ${n}`,
      email: `doador${n}@teste.com`,
      senhaHash: "hash-secreto",
      role: "ESTABELECIMENTO",
      estabelecimento: { create: { nome: `Feira ${n}`, tipo: "FEIRA", ...BASE } },
    },
  });
}

/** `km` é a distância aproximada ao doador, para o norte. */
export async function criarInstituicao(km = 1, capacidadeKg: number | null = null) {
  const n = ++contador;
  return prisma.usuario.create({
    data: {
      nome: `Responsável ${n}`,
      email: `inst${n}@teste.com`,
      senhaHash: "hash-secreto",
      role: "INSTITUICAO",
      instituicao: {
        create: {
          nome: `Cozinha ${n}`,
          tipo: "COZINHA_SOLIDARIA",
          latitude: BASE.latitude + km / 111,
          longitude: BASE.longitude,
          capacidadeKg,
        },
      },
    },
  });
}

export async function criarExcedenteDe(
  estabelecimentoId: string,
  dados: { tipoAlimento?: string; quantidadeKg?: number } = {},
) {
  return prisma.excedente.create({
    data: {
      estabelecimentoId,
      tipoAlimento: "Tomates maduros",
      quantidadeKg: 10,
      previstoPara: new Date(Date.now() + 6 * 60 * 60 * 1000),
      ...dados,
    },
  });
}
