CREATE TABLE "categorias_productos" (
    "id" TEXT NOT NULL,
    "nombre" VARCHAR(80) NOT NULL,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "categorias_productos_pkey" PRIMARY KEY ("id")
);

INSERT INTO "categorias_productos" ("id", "nombre", "actualizadoEn") VALUES
    ('cat-camas', 'Camas', CURRENT_TIMESTAMP),
    ('cat-roperos', 'Roperos', CURRENT_TIMESTAMP),
    ('cat-mesas', 'Mesas', CURRENT_TIMESTAMP),
    ('cat-sillas', 'Sillas', CURRENT_TIMESTAMP),
    ('cat-muebles-sala', 'Muebles de sala', CURRENT_TIMESTAMP),
    ('cat-otros', 'Otros', CURRENT_TIMESTAMP);

CREATE UNIQUE INDEX "categorias_productos_nombre_key" ON "categorias_productos"("nombre");

ALTER TABLE "productos" ADD COLUMN "categoriaId" TEXT;
UPDATE "productos" SET "categoriaId" = CASE "categoria"::TEXT
    WHEN 'CAMAS' THEN 'cat-camas'
    WHEN 'ROPEROS' THEN 'cat-roperos'
    WHEN 'MESAS' THEN 'cat-mesas'
    WHEN 'SILLAS' THEN 'cat-sillas'
    WHEN 'MUEBLES_DE_SALA' THEN 'cat-muebles-sala'
    WHEN 'OTROS' THEN 'cat-otros'
END;
ALTER TABLE "productos" DROP COLUMN "categoria";
ALTER TABLE "productos" ALTER COLUMN "categoriaId" SET NOT NULL;
DROP INDEX IF EXISTS "productos_categoria_idx";
CREATE INDEX "productos_categoriaId_idx" ON "productos"("categoriaId");
ALTER TABLE "productos" ADD CONSTRAINT "productos_categoriaId_fkey"
    FOREIGN KEY ("categoriaId") REFERENCES "categorias_productos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
DROP TYPE "CategoriaProducto";
