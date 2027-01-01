// prisma/seed.ts
import "dotenv/config";

import { prisma } from "../src/lib/db";
import { buscarFatoresLocais } from "../src/lib/ai/metricas-ambientais";
import { calcularDistanciaKm } from "../src/lib/geo";
import bcrypt from "bcryptjs";

const SALT_ROUNDS = 12;
const SENHA_PADRAO = "recolhe123";

const LOCAIS = {
  feiraCentral: { latitude: -19.9227, longitude: -43.9451 }, // Mercado Central, BH
  mercadoSavassi: { latitude: -19.9386, longitude: -43.9375 }, // Savassi, BH
  produtorContagem: { latitude: -19.9317, longitude: -44.0536 }, // Contagem, RMBH

  ongBarroPreto: { latitude: -19.9351, longitude: -43.9422 }, // Barro Preto, BH (perto da feira)
  bancoAlimentosCidadeNova: { latitude: -19.8847, longitude: -43.9151 }, // Cidade Nova, BH (mais longe)
  cozinhaSolidariaBetim: { latitude: -19.9678, longitude: -44.1986 }, // Betim, RMBH (bem mais longe)
};

/** Mesma conta que o sistema faz ao concluir uma coleta. */
function impactoDe(tipoAlimento: string, quantidadeKg: number) {
  const fatores = buscarFatoresLocais(tipoAlimento);
  if (!fatores) throw new Error(`Sem fatores ambientais para "${tipoAlimento}"`);
  return {
    aguaVirtualLitro: quantidadeKg * fatores.aguaVirtualLitroPorKg,
    co2EvitadoKg: quantidadeKg * fatores.co2KgPorKg,
    areaAgricolaM2: quantidadeKg * fatores.areaAgricolaM2PorKg,
  };
}

function horasAPartirDeAgora(horas: number): Date {
  return new Date(Date.now() + horas * 60 * 60 * 1000);
}

function diasAPartirDeAgora(dias: number): Date {
  return new Date(Date.now() + dias * 24 * 60 * 60 * 1000);
}

async function main() {
  // Este script apaga excedentes e convites e cria contas com senha conhecida.
  if (process.env.NODE_ENV === "production") {
    throw new Error("O seed é só para demonstração local. Não rode em produção.");
  }

  console.log("Semeando banco de dados do ReColhe...\n");

  const senhaHash = await bcrypt.hash(SENHA_PADRAO, SALT_ROUNDS);

  const admin = await prisma.usuario.upsert({
    where: { email: "admin@recolhe.com" },
    update: {},
    create: {
      nome: "Administradora ReColhe",
      email: "admin@recolhe.com",
      senhaHash,
      role: "ADMIN",
    },
  });
  console.log(`Admin criado: ${admin.email}`);

  const feira = await prisma.estabelecimento.upsert({
    where: { id: "seed-estab-feira-central" },
    update: {},
    create: {
      id: "seed-estab-feira-central",
      nome: "Feira Livre do Mercado Central",
      tipo: "FEIRA",
      ...LOCAIS.feiraCentral,
    },
  });

  const mercado = await prisma.estabelecimento.upsert({
    where: { id: "seed-estab-mercado-savassi" },
    update: {},
    create: {
      id: "seed-estab-mercado-savassi",
      nome: "Mercado Savassi",
      tipo: "MERCADO",
      ...LOCAIS.mercadoSavassi,
    },
  });

  const produtor = await prisma.estabelecimento.upsert({
    where: { id: "seed-estab-produtor-contagem" },
    update: {},
    create: {
      id: "seed-estab-produtor-contagem",
      nome: "Hortifruti Vale Verde",
      tipo: "PRODUTOR",
      ...LOCAIS.produtorContagem,
    },
  });

  await prisma.usuario.upsert({
    where: { email: "feira@recolhe.com" },
    update: {},
    create: {
      nome: "Zé da Feira",
      email: "feira@recolhe.com",
      senhaHash,
      role: "ESTABELECIMENTO",
      estabelecimentoId: feira.id,
    },
  });

  await prisma.usuario.upsert({
    where: { email: "mercado@recolhe.com" },
    update: {},
    create: {
      nome: "Ana Savassi",
      email: "mercado@recolhe.com",
      senhaHash,
      role: "ESTABELECIMENTO",
      estabelecimentoId: mercado.id,
    },
  });

  await prisma.usuario.upsert({
    where: { email: "produtor@recolhe.com" },
    update: {},
    create: {
      nome: "Carlos Vale Verde",
      email: "produtor@recolhe.com",
      senhaHash,
      role: "ESTABELECIMENTO",
      estabelecimentoId: produtor.id,
    },
  });

  console.log("3 estabelecimentos criados: feira, mercado, produtor");

  const ong = await prisma.instituicao.upsert({
    where: { id: "seed-inst-ong-barro-preto" },
    update: {},
    create: {
      id: "seed-inst-ong-barro-preto",
      nome: "ONG Mesa Solidária",
      tipo: "ONG",
      capacidadeKg: 80,
      ...LOCAIS.ongBarroPreto,
    },
  });

  const bancoAlimentos = await prisma.instituicao.upsert({
    where: { id: "seed-inst-banco-cidade-nova" },
    update: {},
    create: {
      id: "seed-inst-banco-cidade-nova",
      nome: "Banco de Alimentos Cidade Nova",
      tipo: "BANCO_DE_ALIMENTOS",
      capacidadeKg: 500,
      ...LOCAIS.bancoAlimentosCidadeNova,
    },
  });

  const cozinhaSolidaria = await prisma.instituicao.upsert({
    where: { id: "seed-inst-cozinha-betim" },
    update: {},
    create: {
      id: "seed-inst-cozinha-betim",
      nome: "Cozinha Solidária de Betim",
      tipo: "COZINHA_SOLIDARIA",
      capacidadeKg: 150,
      ...LOCAIS.cozinhaSolidariaBetim,
    },
  });

  await prisma.usuario.upsert({
    where: { email: "ong@recolhe.com" },
    update: {},
    create: {
      nome: "Marina Mesa Solidária",
      email: "ong@recolhe.com",
      senhaHash,
      role: "INSTITUICAO",
      instituicaoId: ong.id,
    },
  });

  await prisma.usuario.upsert({
    where: { email: "banco@recolhe.com" },
    update: {},
    create: {
      nome: "Roberto Cidade Nova",
      email: "banco@recolhe.com",
      senhaHash,
      role: "INSTITUICAO",
      instituicaoId: bancoAlimentos.id,
    },
  });

  await prisma.usuario.upsert({
    where: { email: "cozinha@recolhe.com" },
    update: {},
    create: {
      nome: "Fernanda Betim",
      email: "cozinha@recolhe.com",
      senhaHash,
      role: "INSTITUICAO",
      instituicaoId: cozinhaSolidaria.id,
    },
  });

  console.log(
    "3 instituições criadas: ONG, banco de alimentos, cozinha solidária",
  );

  await prisma.match.deleteMany({});
  await prisma.excedente.deleteMany({});
  console.log("Excedentes e matches anteriores limpos");

  await prisma.excedente.create({
    data: {
      estabelecimentoId: feira.id,
      tipoAlimento: "Verduras e legumes variados",
      quantidadeKg: 45,
      previstoPara: horasAPartirDeAgora(6),
      status: "DISPONIVEL",
    },
  });

  const excedenteComFila = await prisma.excedente.create({
    data: {
      estabelecimentoId: mercado.id,
      tipoAlimento: "Pães e frios próximos do vencimento",
      quantidadeKg: 22,
      previstoPara: horasAPartirDeAgora(4),
      status: "DISPONIVEL",
    },
  });

  const distOngMercado = calcularDistanciaKm(
    mercado.latitude,
    mercado.longitude,
    ong.latitude,
    ong.longitude,
  );
  const distBancoMercado = calcularDistanciaKm(
    mercado.latitude,
    mercado.longitude,
    bancoAlimentos.latitude,
    bancoAlimentos.longitude,
  );
  const distCozinhaMercado = calcularDistanciaKm(
    mercado.latitude,
    mercado.longitude,
    cozinhaSolidaria.latitude,
    cozinhaSolidaria.longitude,
  );

  await prisma.match.create({
    data: {
      excedenteId: excedenteComFila.id,
      instituicaoId: ong.id,
      distanciaKm: distOngMercado,
      status: "PENDENTE",
      posicao: 1,
      expiraEm: horasAPartirDeAgora(2),
    },
  });
  await prisma.match.create({
    data: {
      excedenteId: excedenteComFila.id,
      instituicaoId: bancoAlimentos.id,
      distanciaKm: distBancoMercado,
      status: "PENDENTE",
      posicao: 2,
      expiraEm: horasAPartirDeAgora(2),
    },
  });
  await prisma.match.create({
    data: {
      excedenteId: excedenteComFila.id,
      instituicaoId: cozinhaSolidaria.id,
      distanciaKm: distCozinhaMercado,
      status: "PENDENTE",
      posicao: 3,
      expiraEm: horasAPartirDeAgora(2),
    },
  });

  const excedenteComFilaDeEspera = await prisma.excedente.create({
    data: {
      estabelecimentoId: produtor.id,
      tipoAlimento: "Bananas e mangas maduras",
      quantidadeKg: 30,
      previstoPara: horasAPartirDeAgora(5),
      status: "DISPONIVEL",
    },
  });

  const distOngProdutor = calcularDistanciaKm(
    produtor.latitude,
    produtor.longitude,
    ong.latitude,
    ong.longitude,
  );
  const distCozinhaProdutor = calcularDistanciaKm(
    produtor.latitude,
    produtor.longitude,
    cozinhaSolidaria.latitude,
    cozinhaSolidaria.longitude,
  );
  const distBancoProdutor = calcularDistanciaKm(
    produtor.latitude,
    produtor.longitude,
    bancoAlimentos.latitude,
    bancoAlimentos.longitude,
  );

  await prisma.match.create({
    data: {
      excedenteId: excedenteComFilaDeEspera.id,
      instituicaoId: bancoAlimentos.id,
      distanciaKm: distBancoProdutor,
      status: "PENDENTE",
      posicao: 1,
      expiraEm: horasAPartirDeAgora(2),
    },
  });
  await prisma.match.create({
    data: {
      excedenteId: excedenteComFilaDeEspera.id,
      instituicaoId: ong.id,
      distanciaKm: distOngProdutor,
      status: "FILA",
      posicao: 2,
    },
  });
  await prisma.match.create({
    data: {
      excedenteId: excedenteComFilaDeEspera.id,
      instituicaoId: cozinhaSolidaria.id,
      distanciaKm: distCozinhaProdutor,
      status: "FILA",
      posicao: 3,
    },
  });

  const excedenteReservado = await prisma.excedente.create({
    data: {
      estabelecimentoId: produtor.id,
      tipoAlimento: "Tomates fora do padrão estético",
      quantidadeKg: 60,
      previstoPara: horasAPartirDeAgora(10),
      status: "RESERVADO",
    },
  });

  await prisma.match.create({
    data: {
      excedenteId: excedenteReservado.id,
      instituicaoId: bancoAlimentos.id,
      distanciaKm: distBancoProdutor,
      status: "CONFIRMADO",
      posicao: 1,
    },
  });

  const excedenteColetado1 = await prisma.excedente.create({
    data: {
      estabelecimentoId: feira.id,
      tipoAlimento: "Frutas maduras (banana, mamão, laranja)",
      quantidadeKg: 38,
      previstoPara: diasAPartirDeAgora(-2),
      status: "COLETADO",
    },
  });

  const distOngFeira = calcularDistanciaKm(
    feira.latitude,
    feira.longitude,
    ong.latitude,
    ong.longitude,
  );

  await prisma.match.create({
    data: {
      excedenteId: excedenteColetado1.id,
      instituicaoId: ong.id,
      distanciaKm: distOngFeira,
      status: "CONCLUIDO",
      posicao: 1,
      ...impactoDe(excedenteColetado1.tipoAlimento, excedenteColetado1.quantidadeKg),
    },
  });

  const excedenteColetado2 = await prisma.excedente.create({
    data: {
      estabelecimentoId: mercado.id,
      tipoAlimento: "Arroz e feijão (embalagens danificadas)",
      quantidadeKg: 90,
      previstoPara: diasAPartirDeAgora(-5),
      status: "COLETADO",
    },
  });

  await prisma.match.create({
    data: {
      excedenteId: excedenteColetado2.id,
      instituicaoId: cozinhaSolidaria.id,
      distanciaKm: distCozinhaMercado,
      status: "CONCLUIDO",
      posicao: 1,
      ...impactoDe(excedenteColetado2.tipoAlimento, excedenteColetado2.quantidadeKg),
    },
  });

  const excedenteExpirado = await prisma.excedente.create({
    data: {
      estabelecimentoId: produtor.id,
      tipoAlimento: "Alface e couve",
      quantidadeKg: 15,
      previstoPara: diasAPartirDeAgora(-1),
      status: "EXPIRADO",
    },
  });

  await prisma.match.create({
    data: {
      excedenteId: excedenteExpirado.id,
      instituicaoId: bancoAlimentos.id,
      distanciaKm: distBancoProdutor,
      status: "EXPIRADO",
      posicao: 1,
      expiraEm: diasAPartirDeAgora(-1),
    },
  });

  const excedenteComCancelado = await prisma.excedente.create({
    data: {
      estabelecimentoId: feira.id,
      tipoAlimento: "Pimentões e pepinos",
      quantidadeKg: 18,
      previstoPara: horasAPartirDeAgora(8),
      status: "DISPONIVEL",
    },
  });

  await prisma.match.create({
    data: {
      excedenteId: excedenteComCancelado.id,
      instituicaoId: ong.id,
      distanciaKm: distOngFeira,
      status: "CANCELADO",
      posicao: 1,
    },
  });

  console.log("8 excedentes criados, cobrindo todos os status");
  console.log(
    "11 matches criados, cobrindo todo o ciclo de vida (fila de espera, 3 pendentes simultâneos, confirmado, concluído, cancelado, expirado)",
  );

  const usuariosParaPreferencia = await prisma.usuario.findMany({
    where: { role: { in: ["ESTABELECIMENTO", "INSTITUICAO"] } },
    select: { id: true },
  });

  for (const usuario of usuariosParaPreferencia) {
    if (!usuario.id) continue;
    await prisma.preferenciaNotificacao.upsert({
      where: { usuarioId: usuario.id },
      update: {},
      create: {
        usuarioId: usuario.id,
        eventos: ["MATCH_CRIADO", "MATCH_CONFIRMADO", "MATCH_CONCLUIDO"],
      },
    });
  }
  console.log(
    `Preferências de notificação criadas para ${usuariosParaPreferencia.length} usuários`,
  );

  console.log("\nSeed concluído.");
  console.log("─────────────────────────────────────────────");
  console.log(
    "Contas de demonstração (senha para todas: " + SENHA_PADRAO + ")",
  );
  console.log("─────────────────────────────────────────────");
  console.log("  Admin:        admin@recolhe.com");
  console.log("  Feira:        feira@recolhe.com");
  console.log("  Mercado:      mercado@recolhe.com");
  console.log("  Produtor:     produtor@recolhe.com");
  console.log("  ONG:          ong@recolhe.com");
  console.log("  Banco:        banco@recolhe.com");
  console.log("  Cozinha:      cozinha@recolhe.com");
  console.log("─────────────────────────────────────────────");
}

main()
  .catch((erro) => {
    console.error("Erro ao semear o banco:", erro);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    process.exit(process.exitCode ?? 0);
  });
