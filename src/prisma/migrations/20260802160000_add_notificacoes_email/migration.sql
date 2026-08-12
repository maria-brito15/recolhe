-- CreateEnum
CREATE TYPE "StatusNotificacaoEmail" AS ENUM ('SUCESSO', 'FALHA', 'PENDENTE');

-- CreateTable
CREATE TABLE "notificacoes_email" (
    "id" TEXT NOT NULL,
    "usuario_id" TEXT,
    "destinatario_email" TEXT NOT NULL,
    "evento" "EventoWebhook" NOT NULL,
    "assunto" TEXT NOT NULL,
    "payload" TEXT NOT NULL,
    "status" "StatusNotificacaoEmail" NOT NULL DEFAULT 'PENDENTE',
    "tentativas" INTEGER NOT NULL DEFAULT 0,
    "erro" TEXT,
    "proxima_tentativa_em" TIMESTAMP(3),
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "enviada_em" TIMESTAMP(3),

    CONSTRAINT "notificacoes_email_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "preferencias_notificacao" (
    "id" TEXT NOT NULL,
    "usuario_id" TEXT NOT NULL,
    "eventos" "EventoWebhook"[],
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "preferencias_notificacao_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "notificacoes_email_usuario_id_idx" ON "notificacoes_email"("usuario_id");

-- CreateIndex
CREATE INDEX "notificacoes_email_status_idx" ON "notificacoes_email"("status");

-- CreateIndex
CREATE INDEX "notificacoes_email_evento_idx" ON "notificacoes_email"("evento");

-- CreateIndex
CREATE INDEX "notificacoes_email_proxima_tentativa_em_idx" ON "notificacoes_email"("proxima_tentativa_em");

-- CreateIndex
CREATE UNIQUE INDEX "preferencias_notificacao_usuario_id_key" ON "preferencias_notificacao"("usuario_id");

-- AddForeignKey
ALTER TABLE "notificacoes_email" ADD CONSTRAINT "notificacoes_email_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "preferencias_notificacao" ADD CONSTRAINT "preferencias_notificacao_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;
