-- AlterEnum
ALTER TYPE "StatusMatch" ADD VALUE 'FILA';
ALTER TYPE "StatusMatch" ADD VALUE 'EXPIRADO';

-- AlterTable
ALTER TABLE "matches" ADD COLUMN "posicao" INTEGER;
ALTER TABLE "matches" ADD COLUMN "expiraEm" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "matches_status_expiraEm_idx" ON "matches"("status", "expiraEm");