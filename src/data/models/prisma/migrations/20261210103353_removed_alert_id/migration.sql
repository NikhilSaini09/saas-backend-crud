/*
  Warnings:

  - You are about to drop the column `mongoAlertId` on the `incidents` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX "incidents_mongoAlertId_key";

-- AlterTable
ALTER TABLE "incidents" DROP COLUMN "mongoAlertId";
