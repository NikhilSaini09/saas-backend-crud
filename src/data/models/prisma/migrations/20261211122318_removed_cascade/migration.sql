-- DropForeignKey
ALTER TABLE "incidents" DROP CONSTRAINT "incidents_assigneeId_fkey";

-- AddForeignKey
ALTER TABLE "incidents" ADD CONSTRAINT "incidents_assigneeId_fkey" FOREIGN KEY ("assigneeId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
