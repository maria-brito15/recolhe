-- CreateEnum
CREATE TYPE "NivelErro" AS ENUM ('WARN', 'ERROR', 'FATAL');

-- CreateEnum
CREATE TYPE "StatusErroSistema" AS ENUM ('ABERTO', 'RESOLVIDO', 'IGNORADO');

-- CreateTable
CREATE TABLE "logs" (
    "id" TEXT NOT NULL,
    "usuario_id" TEXT,
    "acao" TEXT NOT NULL,
    "detalhes" TEXT,
    "ip" TEXT,
    "user_agent" TEXT,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "erros_sistema" (
    "id" TEXT NOT NULL,
    "hash" TEXT NOT NULL,
    "nivel" "NivelErro" NOT NULL DEFAULT 'ERROR',
    "contexto" TEXT NOT NULL,
    "mensagem" TEXT NOT NULL,
    "stack" TEXT,
    "metadata" TEXT,
    "status" "StatusErroSistema" NOT NULL DEFAULT 'ABERTO',
    "ocorrencias" INTEGER NOT NULL DEFAULT 1,
    "primeira_ocorrencia_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ultima_ocorrencia_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "erros_sistema_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "metricas_rota" (
    "id" TEXT NOT NULL,
    "rota" TEXT NOT NULL,
    "metodo" TEXT NOT NULL,
    "janela_hora" TIMESTAMP(3) NOT NULL,
    "total_requisicoes" INTEGER NOT NULL DEFAULT 0,
    "total_erros" INTEGER NOT NULL DEFAULT 0,
    "soma_duracao_ms" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "duracao_maxima_ms" DOUBLE PRECISION NOT NULL DEFAULT 0,

    CONSTRAINT "metricas_rota_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "erros_sistema_status_idx" ON "erros_sistema"("status");

-- CreateIndex
CREATE INDEX "erros_sistema_nivel_idx" ON "erros_sistema"("nivel");

-- CreateIndex
CREATE INDEX "erros_sistema_ultima_ocorrencia_em_idx" ON "erros_sistema"("ultima_ocorrencia_em");

-- CreateIndex
CREATE UNIQUE INDEX "erros_sistema_hash_key" ON "erros_sistema"("hash");

-- CreateIndex
CREATE INDEX "metricas_rota_janela_hora_idx" ON "metricas_rota"("janela_hora");

-- CreateIndex
CREATE UNIQUE INDEX "metricas_rota_rota_metodo_janela_hora_key" ON "metricas_rota"("rota", "metodo", "janela_hora");

-- AddForeignKey
ALTER TABLE "logs" ADD CONSTRAINT "logs_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;
