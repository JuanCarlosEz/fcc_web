CREATE TYPE "EstadoPedido" AS ENUM ('PENDIENTE', 'EN_ELABORACION', 'LISTO_PARA_ENTREGA', 'ENTREGADO');

ALTER TABLE "detalle_ventas" ALTER COLUMN "productoId" DROP NOT NULL;
ALTER TABLE "ventas"
    ADD COLUMN "anticipoAplicado" DECIMAL(12,2) NOT NULL DEFAULT 0,
    ADD COLUMN "saldoCobrado" DECIMAL(12,2) NOT NULL DEFAULT 0,
    ADD COLUMN "pedidoId" TEXT;

CREATE TABLE "pedidos" (
    "id" TEXT NOT NULL,
    "codigo" VARCHAR(40) NOT NULL,
    "clienteId" TEXT NOT NULL,
    "vendedorId" TEXT NOT NULL,
    "tipoMueble" VARCHAR(120) NOT NULL,
    "especificaciones" TEXT NOT NULL,
    "imagenReferenciaUrl" TEXT,
    "imagenReferenciaId" VARCHAR(255),
    "precioAcordado" DECIMAL(12,2) NOT NULL,
    "anticipo" DECIMAL(12,2) NOT NULL,
    "saldoPendiente" DECIMAL(12,2) NOT NULL,
    "fechaEntrega" DATE NOT NULL,
    "fechaEntregaReal" TIMESTAMP(3),
    "estado" "EstadoPedido" NOT NULL DEFAULT 'PENDIENTE',
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "pedidos_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "pedidos_codigo_key" ON "pedidos"("codigo");
CREATE UNIQUE INDEX "ventas_pedidoId_key" ON "ventas"("pedidoId");
CREATE INDEX "pedidos_clienteId_idx" ON "pedidos"("clienteId");
CREATE INDEX "pedidos_vendedorId_idx" ON "pedidos"("vendedorId");
CREATE INDEX "pedidos_estado_idx" ON "pedidos"("estado");
CREATE INDEX "pedidos_fechaEntrega_idx" ON "pedidos"("fechaEntrega");

ALTER TABLE "pedidos" ADD CONSTRAINT "pedidos_clienteId_fkey"
    FOREIGN KEY ("clienteId") REFERENCES "clientes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "pedidos" ADD CONSTRAINT "pedidos_vendedorId_fkey"
    FOREIGN KEY ("vendedorId") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ventas" ADD CONSTRAINT "ventas_pedidoId_fkey"
    FOREIGN KEY ("pedidoId") REFERENCES "pedidos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
