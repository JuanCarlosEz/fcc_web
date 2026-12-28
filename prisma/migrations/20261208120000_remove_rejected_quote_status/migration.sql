-- Preserve existing quotation records while removing the rejected status.
UPDATE "cotizaciones"
SET "estado" = 'ELABORADA'
WHERE "estado"::text = 'RECHAZADA';

ALTER TYPE "EstadoCotizacion" RENAME TO "EstadoCotizacion_old";
CREATE TYPE "EstadoCotizacion" AS ENUM ('ELABORADA', 'ACEPTADA', 'CONVERTIDA');

ALTER TABLE "cotizaciones" ALTER COLUMN "estado" DROP DEFAULT;
ALTER TABLE "cotizaciones"
  ALTER COLUMN "estado" TYPE "EstadoCotizacion"
  USING ("estado"::text::"EstadoCotizacion");
ALTER TABLE "cotizaciones" ALTER COLUMN "estado" SET DEFAULT 'ELABORADA';

DROP TYPE "EstadoCotizacion_old";
