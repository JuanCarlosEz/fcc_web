CREATE TABLE "pedido_muebles" (
    "id" TEXT NOT NULL,
    "pedidoId" TEXT NOT NULL,
    "nombre" VARCHAR(120) NOT NULL,
    "especificaciones" TEXT NOT NULL,
    "imagenReferenciaUrl" TEXT,
    "imagenReferenciaId" VARCHAR(255),
    "precioAcordado" DECIMAL(12,2) NOT NULL,
    CONSTRAINT "pedido_muebles_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "pedido_muebles_pedidoId_idx" ON "pedido_muebles"("pedidoId");
ALTER TABLE "pedido_muebles" ADD CONSTRAINT "pedido_muebles_pedidoId_fkey"
    FOREIGN KEY ("pedidoId") REFERENCES "pedidos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "pedido_muebles" (
    "id", "pedidoId", "nombre", "especificaciones", "imagenReferenciaUrl", "imagenReferenciaId", "precioAcordado"
)
SELECT
    'legacy_' || md5("id"), "id", "tipoMueble", "especificaciones", "imagenReferenciaUrl", "imagenReferenciaId", "precioAcordado"
FROM "pedidos";
