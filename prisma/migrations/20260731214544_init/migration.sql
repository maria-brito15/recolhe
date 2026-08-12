-- CreateEnum
CREATE TYPE "RoleUsuario" AS ENUM ('ESTABELECIMENTO', 'INSTITUICAO', 'ADMIN');

-- CreateEnum
CREATE TYPE "TipoEstabelecimento" AS ENUM ('FEIRA', 'MERCADO', 'PRODUTOR');

-- CreateEnum
CREATE TYPE "TipoInstituicao" AS ENUM ('ONG', 'BANCO_DE_ALIMENTOS', 'COZINHA_SOLIDARIA');

-- CreateEnum
CREATE TYPE "StatusExcedente" AS ENUM ('DISPONIVEL', 'RESERVADO', 'COLETADO', 'EXPIRADO');

-- CreateEnum
CREATE TYPE "StatusMatch" AS ENUM ('PENDENTE', 'CONFIRMADO', 'CONCLUIDO', 'CANCELADO');

-- CreateTable
CREATE TABLE "usuarios" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "senhaHash" TEXT NOT NULL,
    "role" "RoleUsuario" NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,
    "estabelecimentoId" TEXT,
    "instituicaoId" TEXT,

    CONSTRAINT "usuarios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "estabelecimentos" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "tipo" "TipoEstabelecimento" NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "estabelecimentos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "instituicoes" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "tipo" "TipoInstituicao" NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "capacidadeKg" DOUBLE PRECISION,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "instituicoes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "excedentes" (
    "id" TEXT NOT NULL,
    "estabelecimentoId" TEXT NOT NULL,
    "tipoAlimento" TEXT NOT NULL,
    "quantidadeKg" DOUBLE PRECISION NOT NULL,
    "previstoPara" TIMESTAMP(3) NOT NULL,
    "status" "StatusExcedente" NOT NULL DEFAULT 'DISPONIVEL',
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "excedentes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "matches" (
    "id" TEXT NOT NULL,
    "excedenteId" TEXT NOT NULL,
    "instituicaoId" TEXT NOT NULL,
    "distanciaKm" DOUBLE PRECISION,
    "status" "StatusMatch" NOT NULL DEFAULT 'PENDENTE',
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "matches_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_email_key" ON "usuarios"("email");

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_estabelecimentoId_key" ON "usuarios"("estabelecimentoId");

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_instituicaoId_key" ON "usuarios"("instituicaoId");

-- CreateIndex
CREATE INDEX "estabelecimentos_tipo_idx" ON "estabelecimentos"("tipo");

-- CreateIndex
CREATE INDEX "instituicoes_tipo_idx" ON "instituicoes"("tipo");

-- CreateIndex
CREATE INDEX "excedentes_status_idx" ON "excedentes"("status");

-- CreateIndex
CREATE INDEX "excedentes_estabelecimentoId_idx" ON "excedentes"("estabelecimentoId");

-- CreateIndex
CREATE INDEX "excedentes_previstoPara_idx" ON "excedentes"("previstoPara");

-- CreateIndex
CREATE INDEX "matches_status_idx" ON "matches"("status");

-- CreateIndex
CREATE INDEX "matches_excedenteId_idx" ON "matches"("excedenteId");

-- CreateIndex
CREATE INDEX "matches_instituicaoId_idx" ON "matches"("instituicaoId");

-- AddForeignKey
ALTER TABLE "usuarios" ADD CONSTRAINT "usuarios_estabelecimentoId_fkey" FOREIGN KEY ("estabelecimentoId") REFERENCES "estabelecimentos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "usuarios" ADD CONSTRAINT "usuarios_instituicaoId_fkey" FOREIGN KEY ("instituicaoId") REFERENCES "instituicoes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "excedentes" ADD CONSTRAINT "excedentes_estabelecimentoId_fkey" FOREIGN KEY ("estabelecimentoId") REFERENCES "estabelecimentos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "matches" ADD CONSTRAINT "matches_excedenteId_fkey" FOREIGN KEY ("excedenteId") REFERENCES "excedentes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "matches" ADD CONSTRAINT "matches_instituicaoId_fkey" FOREIGN KEY ("instituicaoId") REFERENCES "instituicoes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
