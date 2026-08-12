// prisma/seed.ts
//
// Popula o banco com um cenário de demonstração completo e coerente do
// ReColhe: estabelecimentos e instituições em Belo Horizonte (sede da
// PUC Minas), um usuário por entidade + um admin, excedentes em todos os
// status possíveis e matches cobrindo o ciclo de vida inteiro (fila,
// pendente, confirmado, concluído, cancelado, expirado) — incluindo
// métricas de impacto ambiental já calculadas nos matches concluídos,
// para que o dashboard e os relatórios tenham o que mostrar assim que o
// projeto sobe pela primeira vez.
//
// Idempotente: pode ser rodado várias vezes (`npm run db:seed`) sem
// duplicar dados — usa `upsert` por email/id e limpa apenas as tabelas
// transacionais (excedentes/matches) a cada execução, preservando o
// restante do histórico administrativo (logs, webhooks) se já existir.

// Carrega o .env manualmente ANTES de qualquer outro import ser
// processado. O `next dev` faz isso sozinho, mas rodar este script via
// `tsx prisma/seed.ts` é Node puro — sem esse carregamento, `lib/db.ts`
// não encontra DATABASE_URL e falha ao instanciar o Prisma Client.
import "dotenv/config";

// Reaproveita exatamente o mesmo cliente Prisma (com o driver adapter
// pg já configurado) que o resto da aplicação usa em src/lib/db.ts. O
// Prisma 7 exige um adapter explícito para conectar ao Postgres — um
// `new PrismaClient()` "cru" aqui falharia com
// "PrismaClient was instantiated without any options. A driver adapter
// is required to connect to your database."
import { prisma } from "../src/lib/db";
import bcrypt from "bcryptjs";

const SALT_ROUNDS = 12;
const SENHA_PADRAO = "recolhe123";

// Coordenadas reais de Belo Horizonte e região metropolitana, escolhidas
// para gerar distâncias variadas (de ~1km a ~20km) entre estabelecimentos
// e instituições, o suficiente para exercitar o matching por proximidade.
const LOCAIS = {
  feiraCentral: { latitude: -19.9227, longitude: -43.9451 }, // Mercado Central, BH
  mercadoSavassi: { latitude: -19.9386, longitude: -43.9375 }, // Savassi, BH
  produtorContagem: { latitude: -19.9317, longitude: -44.0536 }, // Contagem, RMBH

  ongBarroPreto: { latitude: -19.9351, longitude: -43.9422 }, // Barro Preto, BH (perto da feira)
  bancoAlimentosCidadeNova: { latitude: -19.8847, longitude: -43.9151 }, // Cidade Nova, BH (mais longe)
  cozinhaSolidariaBetim: { latitude: -19.9678, longitude: -44.1986 }, // Betim, RMBH (bem mais longe)
};

function paraRadianos(graus: number): number {
  return (graus * Math.PI) / 180;
}

function calcularDistanciaKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const RAIO_TERRA_KM = 6371;
  const dLat = paraRadianos(lat2 - lat1);
  const dLon = paraRadianos(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(paraRadianos(lat1)) *
      Math.cos(paraRadianos(lat2)) *
      Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(RAIO_TERRA_KM * c * 100) / 100;
}

function horasAPartirDeAgora(horas: number): Date {
  return new Date(Date.now() + horas * 60 * 60 * 1000);
}

function diasAPartirDeAgora(dias: number): Date {
  return new Date(Date.now() + dias * 24 * 60 * 60 * 1000);
}

async function main() {
  console.log("Semeando banco de dados do ReColhe...\n");

  const senhaHash = await bcrypt.hash(SENHA_PADRAO, SALT_ROUNDS);

  // ---------------------------------------------------------------------
  // 1. Admin
  // ---------------------------------------------------------------------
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

  // ---------------------------------------------------------------------
  // 2. Estabelecimentos + usuários vinculados
  // ---------------------------------------------------------------------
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

  // ---------------------------------------------------------------------
  // 3. Instituições + usuários vinculados
  // ---------------------------------------------------------------------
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

  console.log("3 instituições criadas: ONG, banco de alimentos, cozinha solidária");

  // ---------------------------------------------------------------------
  // 4. Excedentes e matches
  //
  // Limpamos e recriamos essas duas tabelas a cada execução, já que são
  // dados transacionais (não faz sentido "upsert" um excedente de
  // demonstração — é mais simples e previsível recomeçar do zero aqui).
  // ---------------------------------------------------------------------
  await prisma.match.deleteMany({});
  await prisma.excedente.deleteMany({});
  console.log("Excedentes e matches anteriores limpos");

  // --- Excedente 1: DISPONÍVEL, ainda sem match algum ---
  await prisma.excedente.create({
    data: {
      estabelecimentoId: feira.id,
      tipoAlimento: "Verduras e legumes variados",
      quantidadeKg: 45,
      previstoPara: horasAPartirDeAgora(6),
      status: "DISPONIVEL",
    },
  });

  // --- Excedente 2: DISPONÍVEL, com as 3 instituições PENDENTES ao mesmo
  //     tempo (limite máximo de convites ativos simultâneos do sistema) —
  //     é o cenário mais rico para demonstrar a fila ao vivo: dá pra
  //     confirmar/cancelar/expirar qualquer uma das três e observar que,
  //     como não há ninguém em FILA atrás delas, nada é promovido depois. ---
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

  // --- Excedente 2b: DISPONÍVEL, com 1 PENDENTE + 2 na FILA de espera —
  //     complementa o cenário acima mostrando o outro caso possível: a
  //     fila de espera de verdade, que avança automaticamente quando o
  //     match PENDENTE da vez é confirmado, cancelado ou expira. ---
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

  // --- Excedente 3: RESERVADO, com match CONFIRMADO ---
  const excedenteReservado = await prisma.excedente.create({
    data: {
      estabelecimentoId: produtor.id,
      tipoAlimento: "Tomates fora do padrão estético",
      quantidadeKg: 60,
      previstoPara: horasAPartirDeAgora(10),
      status: "RESERVADO",
    },
  });

  // distBancoProdutor já foi calculada acima, ao montar o Excedente 2b
  // (mesmo par estabelecimento/instituição — Hortifruti Vale Verde ↔
  // Banco de Alimentos Cidade Nova).
  await prisma.match.create({
    data: {
      excedenteId: excedenteReservado.id,
      instituicaoId: bancoAlimentos.id,
      distanciaKm: distBancoProdutor,
      status: "CONFIRMADO",
      posicao: 1,
    },
  });

  // --- Excedentes 4 e 5: COLETADOS, com matches CONCLUÍDOS e impacto
  //     ambiental já calculado (para o dashboard/relatório ODS terem
  //     números reais desde o primeiro acesso) ---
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
      aguaVirtualLitro: 38 * 180, // aprox. água virtual de frutas/hortaliças
      co2EvitadoKg: 38 * 0.5,
      areaAgricolaM2: 38 * 0.1,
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
      aguaVirtualLitro: 90 * 2500,
      co2EvitadoKg: 90 * 2.5,
      areaAgricolaM2: 90 * 0.3,
    },
  });

  // --- Excedente 6: EXPIRADO (ninguém retirou a tempo), com match EXPIRADO ---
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

  // --- Excedente 7: DISPONÍVEL, com um match CANCELADO no histórico ---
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

  // ---------------------------------------------------------------------
  // 5. Preferências de notificação (uma por usuário não-admin)
  // ---------------------------------------------------------------------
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
  console.log("Contas de demonstração (senha para todas: " + SENHA_PADRAO + ")");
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
    // O pool de conexões do adapter pg pode manter o processo Node vivo
    // mesmo após $disconnect(); forçamos a saída para o script não ficar
    // "pendurado" no terminal depois de terminar.
    process.exit(process.exitCode ?? 0);
  });
