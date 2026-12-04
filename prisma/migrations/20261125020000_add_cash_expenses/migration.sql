CREATE TABLE "egresos_caja" (
    "id" TEXT NOT NULL,
    "proveedor" VARCHAR(150) NOT NULL,
    "concepto" VARCHAR(300) NOT NULL,
    "importe" DECIMAL(12,2) NOT NULL,
    "fecha" DATE NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "egresos_caja_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "egresos_caja_fecha_idx" ON "egresos_caja"("fecha");
CREATE INDEX "egresos_caja_usuarioId_idx" ON "egresos_caja"("usuarioId");

ALTER TABLE "egresos_caja" ADD CONSTRAINT "egresos_caja_usuarioId_fkey"
FOREIGN KEY ("usuarioId") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
