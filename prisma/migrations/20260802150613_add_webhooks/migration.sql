-- CreateEnum
CREATE TYPE "EventoWebhook" AS ENUM ('EXCEDENTE_CRIADO', 'MATCH_CRIADO', 'MATCH_CONFIRMADO', 'MATCH_CONCLUIDO', 'MATCH_CANCELADO', 'MATCH_EXPIRADO');

-- CreateEnum
CREATE TYPE "StatusEntregaWebhook" AS ENUM ('SUCESSO', 'FALHA', 'PENDENTE');

-- CreateTable
CREATE TABLE "webhook_subscriptions" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "segredo" TEXT NOT NULL,
    "eventos" "EventoWebhook"[],
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criado_por_id" TEXT,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "webhook_subscriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "webhook_entregas" (
    "id" TEXT NOT NULL,
    "subscription_id" TEXT NOT NULL,
    "evento" "EventoWebhook" NOT NULL,
    "payload" TEXT NOT NULL,
    "status" "StatusEntregaWebhook" NOT NULL DEFAULT 'PENDENTE',
    "tentativas" INTEGER NOT NULL DEFAULT 0,
    "status_http" INTEGER,
    "resposta_corpo" TEXT,
    "erro" TEXT,
    "proxima_tentativa_em" TIMESTAMP(3),
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "entregue_em" TIMESTAMP(3),

    CONSTRAINT "webhook_entregas_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "webhook_subscriptions_ativo_idx" ON "webhook_subscriptions"("ativo");

-- CreateIndex
CREATE INDEX "webhook_entregas_subscription_id_idx" ON "webhook_entregas"("subscription_id");

-- CreateIndex
CREATE INDEX "webhook_entregas_status_idx" ON "webhook_entregas"("status");

-- CreateIndex
CREATE INDEX "webhook_entregas_proxima_tentativa_em_idx" ON "webhook_entregas"("proxima_tentativa_em");

-- AddForeignKey
ALTER TABLE "webhook_entregas" ADD CONSTRAINT "webhook_entregas_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "webhook_subscriptions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
