ALTER TABLE "pedidos" ADD COLUMN "proveedorId" TEXT;

CREATE INDEX "pedidos_proveedorId_idx" ON "pedidos"("proveedorId");

ALTER TABLE "pedidos"
ADD CONSTRAINT "pedidos_proveedorId_fkey"
FOREIGN KEY ("proveedorId") REFERENCES "proveedores"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;
