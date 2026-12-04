-- CreateEnum
CREATE TYPE "CategoriaProducto" AS ENUM ('CAMAS', 'ROPEROS', 'MESAS', 'SILLAS', 'MUEBLES_DE_SALA', 'OTROS');

-- CreateTable
CREATE TABLE "productos" (
    "id" TEXT NOT NULL,
    "codigo" VARCHAR(40) NOT NULL,
    "nombre" VARCHAR(120) NOT NULL,
    "descripcion" TEXT,
    "caracteristicas" TEXT,
    "categoria" "CategoriaProducto" NOT NULL,
    "alto" DECIMAL(8,2),
    "ancho" DECIMAL(8,2),
    "profundidad" DECIMAL(8,2),
    "precio" DECIMAL(12,2) NOT NULL,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "productos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "producto_colores" (
    "id" TEXT NOT NULL,
    "productoId" TEXT NOT NULL,
    "nombre" VARCHAR(40) NOT NULL,

    CONSTRAINT "producto_colores_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "productos_codigo_key" ON "productos"("codigo");

-- CreateIndex
CREATE INDEX "productos_nombre_idx" ON "productos"("nombre");

-- CreateIndex
CREATE INDEX "productos_categoria_idx" ON "productos"("categoria");

-- CreateIndex
CREATE INDEX "producto_colores_productoId_idx" ON "producto_colores"("productoId");

-- CreateIndex
CREATE UNIQUE INDEX "producto_colores_productoId_nombre_key" ON "producto_colores"("productoId", "nombre");

-- AddForeignKey
ALTER TABLE "producto_colores" ADD CONSTRAINT "producto_colores_productoId_fkey" FOREIGN KEY ("productoId") REFERENCES "productos"("id") ON DELETE CASCADE ON UPDATE CASCADE;
