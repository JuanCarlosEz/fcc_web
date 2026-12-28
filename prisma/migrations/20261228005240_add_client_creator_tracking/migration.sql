-- AlterTable
ALTER TABLE "clientes" ADD COLUMN     "creadoPorId" TEXT;

-- CreateIndex
CREATE INDEX "clientes_creadoPorId_idx" ON "clientes"("creadoPorId");

-- AddForeignKey
ALTER TABLE "clientes" ADD CONSTRAINT "clientes_creadoPorId_fkey" FOREIGN KEY ("creadoPorId") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;
