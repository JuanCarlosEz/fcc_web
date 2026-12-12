ALTER TABLE "productos"
ADD COLUMN "imagenesUrl" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
ADD COLUMN "imagenesPublicId" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

UPDATE "productos"
SET "imagenesUrl" = ARRAY["imagenUrl"]
WHERE "imagenUrl" IS NOT NULL AND "imagenUrl" <> '';

UPDATE "productos"
SET "imagenesPublicId" = ARRAY["imagenPublicId"]
WHERE "imagenPublicId" IS NOT NULL AND "imagenPublicId" <> '';
