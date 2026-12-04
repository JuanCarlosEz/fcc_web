CREATE TYPE "TipoCotizacion" AS ENUM ('TIENDA', 'PEDIDO');
CREATE TYPE "EstadoCotizacion" AS ENUM ('ELABORADA', 'ACEPTADA', 'CONVERTIDA', 'RECHAZADA');

ALTER TABLE "ventas" ADD COLUMN "cotizacionId" TEXT;
ALTER TABLE "pedidos" ADD COLUMN "cotizacionId" TEXT;

CREATE TABLE "cotizaciones" (
    "id" TEXT NOT NULL,
    "codigo" VARCHAR(40) NOT NULL,
    "clienteId" TEXT NOT NULL,
    "vendedorId" TEXT NOT NULL,
    "tipo" "TipoCotizacion" NOT NULL,
    "estado" "EstadoCotizacion" NOT NULL DEFAULT 'ELABORADA',
    "especificaciones" TEXT,
    "fechaEntrega" DATE,
    "subtotal" DECIMAL(12,2) NOT NULL,
    "tasaImpuesto" DECIMAL(5,2) NOT NULL,
    "impuesto" DECIMAL(12,2) NOT NULL,
    "total" DECIMAL(12,2) NOT NULL,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "cotizaciones_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "cotizaciones_detalles" (
    "id" TEXT NOT NULL,
    "cotizacionId" TEXT NOT NULL,
    "productoId" TEXT,
    "productoColorId" TEXT,
    "colorNombre" VARCHAR(40),
    "codigoProducto" VARCHAR(40) NOT NULL,
    "nombreProducto" VARCHAR(120) NOT NULL,
    "cantidad" INTEGER NOT NULL,
    "precioUnitario" DECIMAL(12,2) NOT NULL,
    "subtotal" DECIMAL(12,2) NOT NULL,
    "impuesto" DECIMAL(12,2) NOT NULL,
    "total" DECIMAL(12,2) NOT NULL,
    CONSTRAINT "cotizaciones_detalles_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "cotizaciones_codigo_key" ON "cotizaciones"("codigo");
CREATE UNIQUE INDEX "ventas_cotizacionId_key" ON "ventas"("cotizacionId");
CREATE UNIQUE INDEX "pedidos_cotizacionId_key" ON "pedidos"("cotizacionId");
CREATE INDEX "cotizaciones_clienteId_idx" ON "cotizaciones"("clienteId");
CREATE INDEX "cotizaciones_vendedorId_idx" ON "cotizaciones"("vendedorId");
CREATE INDEX "cotizaciones_creadoEn_idx" ON "cotizaciones"("creadoEn");
CREATE INDEX "cotizaciones_estado_idx" ON "cotizaciones"("estado");
CREATE INDEX "cotizaciones_detalles_cotizacionId_idx" ON "cotizaciones_detalles"("cotizacionId");
CREATE INDEX "cotizaciones_detalles_productoId_idx" ON "cotizaciones_detalles"("productoId");
CREATE INDEX "cotizaciones_detalles_productoColorId_idx" ON "cotizaciones_detalles"("productoColorId");

ALTER TABLE "cotizaciones" ADD CONSTRAINT "cotizaciones_clienteId_fkey"
FOREIGN KEY ("clienteId") REFERENCES "clientes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "cotizaciones" ADD CONSTRAINT "cotizaciones_vendedorId_fkey"
FOREIGN KEY ("vendedorId") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "cotizaciones_detalles" ADD CONSTRAINT "cotizaciones_detalles_cotizacionId_fkey"
FOREIGN KEY ("cotizacionId") REFERENCES "cotizaciones"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "cotizaciones_detalles" ADD CONSTRAINT "cotizaciones_detalles_productoId_fkey"
FOREIGN KEY ("productoId") REFERENCES "productos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "cotizaciones_detalles" ADD CONSTRAINT "cotizaciones_detalles_productoColorId_fkey"
FOREIGN KEY ("productoColorId") REFERENCES "producto_colores"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ventas" ADD CONSTRAINT "ventas_cotizacionId_fkey"
FOREIGN KEY ("cotizacionId") REFERENCES "cotizaciones"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "pedidos" ADD CONSTRAINT "pedidos_cotizacionId_fkey"
FOREIGN KEY ("cotizacionId") REFERENCES "cotizaciones"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
