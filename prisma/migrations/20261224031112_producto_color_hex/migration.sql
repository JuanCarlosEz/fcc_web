-- AlterTable
ALTER TABLE "movimientos_inventario" ALTER COLUMN "fecha" SET DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "producto_colores" ADD COLUMN     "hex" VARCHAR(7);
