/*
  Warnings:

  - The values [FILA,EXPIRADO] on the enum `StatusMatch` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `expiraEm` on the `matches` table. All the data in the column will be lost.
  - You are about to drop the column `posicao` on the `matches` table. All the data in the column will be lost.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "StatusMatch_new" AS ENUM ('PENDENTE', 'CONFIRMADO', 'CONCLUIDO', 'CANCELADO');
ALTER TABLE "public"."matches" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "matches" ALTER COLUMN "status" TYPE "StatusMatch_new" USING ("status"::text::"StatusMatch_new");
ALTER TYPE "StatusMatch" RENAME TO "StatusMatch_old";
ALTER TYPE "StatusMatch_new" RENAME TO "StatusMatch";
DROP TYPE "public"."StatusMatch_old";
ALTER TABLE "matches" ALTER COLUMN "status" SET DEFAULT 'PENDENTE';
COMMIT;

-- DropIndex
DROP INDEX "matches_status_expiraEm_idx";

-- AlterTable
ALTER TABLE "matches" DROP COLUMN "expiraEm",
DROP COLUMN "posicao";
