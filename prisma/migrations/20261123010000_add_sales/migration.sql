CREATE TYPE "TipoComprobante" AS ENUM ('NOTA_VENTA', 'BOLETA', 'FACTURA');

ALTER TABLE "productos" ADD COLUMN "stock" INTEGER NOT NULL DEFAULT 0;

CREATE TABLE "ventas" (
    "id" TEXT NOT NULL,
    "codigo" VARCHAR(40) NOT NULL,
    "clienteId" TEXT NOT NULL,
    "vendedorId" TEXT NOT NULL,
    "tipoComprobante" "TipoComprobante" NOT NULL,
    "subtotal" DECIMAL(12,2) NOT NULL,
    "descuentoPorcentaje" DECIMAL(5,2) NOT NULL,
    "descuento" DECIMAL(12,2) NOT NULL,
    "tasaImpuesto" DECIMAL(5,2) NOT NULL,
    "impuesto" DECIMAL(12,2) NOT NULL,
    "total" DECIMAL(12,2) NOT NULL,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ventas_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "detalle_ventas" (
    "id" TEXT NOT NULL,
    "ventaId" TEXT NOT NULL,
    "productoId" TEXT NOT NULL,
    "codigoProducto" VARCHAR(40) NOT NULL,
    "nombreProducto" VARCHAR(120) NOT NULL,
    "cantidad" INTEGER NOT NULL,
    "precioUnitario" DECIMAL(12,2) NOT NULL,
    "subtotal" DECIMAL(12,2) NOT NULL,
    "descuento" DECIMAL(12,2) NOT NULL,
    "impuesto" DECIMAL(12,2) NOT NULL,
    "total" DECIMAL(12,2) NOT NULL,
    CONSTRAINT "detalle_ventas_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ventas_codigo_key" ON "ventas"("codigo");
CREATE INDEX "ventas_clienteId_idx" ON "ventas"("clienteId");
CREATE INDEX "ventas_vendedorId_idx" ON "ventas"("vendedorId");
CREATE INDEX "ventas_creadoEn_idx" ON "ventas"("creadoEn");
CREATE INDEX "detalle_ventas_ventaId_idx" ON "detalle_ventas"("ventaId");
CREATE INDEX "detalle_ventas_productoId_idx" ON "detalle_ventas"("productoId");

ALTER TABLE "ventas" ADD CONSTRAINT "ventas_clienteId_fkey"
    FOREIGN KEY ("clienteId") REFERENCES "clientes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ventas" ADD CONSTRAINT "ventas_vendedorId_fkey"
    FOREIGN KEY ("vendedorId") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "detalle_ventas" ADD CONSTRAINT "detalle_ventas_ventaId_fkey"
    FOREIGN KEY ("ventaId") REFERENCES "ventas"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "detalle_ventas" ADD CONSTRAINT "detalle_ventas_productoId_fkey"
    FOREIGN KEY ("productoId") REFERENCES "productos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
