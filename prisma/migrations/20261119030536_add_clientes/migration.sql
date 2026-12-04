-- CreateEnum
CREATE TYPE "TipoDocumentoCliente" AS ENUM ('DNI', 'RUC');

-- CreateTable
CREATE TABLE "clientes" (
    "id" TEXT NOT NULL,
    "nombreRazonSocial" VARCHAR(150) NOT NULL,
    "tipoDocumento" "TipoDocumentoCliente" NOT NULL,
    "numeroDocumento" VARCHAR(11) NOT NULL,
    "telefono" VARCHAR(20) NOT NULL,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "clientes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "clientes_numeroDocumento_key" ON "clientes"("numeroDocumento");
