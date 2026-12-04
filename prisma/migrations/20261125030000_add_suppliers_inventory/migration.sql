DO $$ BEGIN
    CREATE TYPE "TipoMovimientoInventario" AS ENUM ('VENTA', 'REPOSICION', 'AJUSTE');
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE "productos" ADD COLUMN IF NOT EXISTS "stockMinimo" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "producto_colores" ADD COLUMN IF NOT EXISTS "stock" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "detalle_ventas" ADD COLUMN IF NOT EXISTS "productoColorId" TEXT;
ALTER TABLE "detalle_ventas" ADD COLUMN IF NOT EXISTS "colorNombre" VARCHAR(40);

-- Existing product stock becomes the initial quantity of its first registered color.
UPDATE "producto_colores" AS pc
SET "stock" = p."stock"
FROM "productos" AS p
WHERE pc."productoId" = p."id"
  AND pc."id" = (
    SELECT first_color."id"
    FROM "producto_colores" AS first_color
    WHERE first_color."productoId" = p."id"
    ORDER BY first_color."nombre", first_color."id"
    LIMIT 1
  );

CREATE TABLE "proveedores" (
    "id" TEXT NOT NULL,
    "nombreRazonSocial" VARCHAR(150) NOT NULL,
    "personaContacto" VARCHAR(120),
    "telefono" VARCHAR(20) NOT NULL,
    "correo" VARCHAR(150),
    "direccion" VARCHAR(250),
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "proveedores_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "proveedores_productos" (
    "proveedorId" TEXT NOT NULL,
    "productoId" TEXT NOT NULL,
    CONSTRAINT "proveedores_productos_pkey" PRIMARY KEY ("proveedorId", "productoId")
);
CREATE INDEX "proveedores_nombreRazonSocial_idx" ON "proveedores"("nombreRazonSocial");
CREATE INDEX "proveedores_productos_productoId_idx" ON "proveedores_productos"("productoId");

CREATE TABLE "movimientos_inventario" (
    "id" TEXT NOT NULL,
    "tipo" "TipoMovimientoInventario" NOT NULL,
    "cantidad" INTEGER NOT NULL,
    "notas" VARCHAR(300),
    "productoId" TEXT NOT NULL,
    "productoColorId" TEXT,
    "proveedorId" TEXT,
    "ventaId" TEXT,
    "usuarioId" TEXT NOT NULL,
    "fecha" DATE NOT NULL DEFAULT CURRENT_DATE,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "movimientos_inventario_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "movimientos_inventario_productoId_creadoEn_idx" ON "movimientos_inventario"("productoId", "creadoEn");
CREATE INDEX "movimientos_inventario_productoColorId_idx" ON "movimientos_inventario"("productoColorId");
CREATE INDEX "movimientos_inventario_proveedorId_idx" ON "movimientos_inventario"("proveedorId");
CREATE INDEX "movimientos_inventario_ventaId_idx" ON "movimientos_inventario"("ventaId");
CREATE INDEX "movimientos_inventario_usuarioId_idx" ON "movimientos_inventario"("usuarioId");

CREATE INDEX "detalle_ventas_productoColorId_idx" ON "detalle_ventas"("productoColorId");
ALTER TABLE "detalle_ventas" ADD CONSTRAINT "detalle_ventas_productoColorId_fkey"
FOREIGN KEY ("productoColorId") REFERENCES "producto_colores"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "proveedores_productos" ADD CONSTRAINT "proveedores_productos_proveedorId_fkey"
FOREIGN KEY ("proveedorId") REFERENCES "proveedores"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "proveedores_productos" ADD CONSTRAINT "proveedores_productos_productoId_fkey"
FOREIGN KEY ("productoId") REFERENCES "productos"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "movimientos_inventario" ADD CONSTRAINT "movimientos_inventario_productoId_fkey"
FOREIGN KEY ("productoId") REFERENCES "productos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "movimientos_inventario" ADD CONSTRAINT "movimientos_inventario_productoColorId_fkey"
FOREIGN KEY ("productoColorId") REFERENCES "producto_colores"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "movimientos_inventario" ADD CONSTRAINT "movimientos_inventario_proveedorId_fkey"
FOREIGN KEY ("proveedorId") REFERENCES "proveedores"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "movimientos_inventario" ADD CONSTRAINT "movimientos_inventario_ventaId_fkey"
FOREIGN KEY ("ventaId") REFERENCES "ventas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "movimientos_inventario" ADD CONSTRAINT "movimientos_inventario_usuarioId_fkey"
FOREIGN KEY ("usuarioId") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Preserve a movement history for catalog sales that predate this inventory ledger.
INSERT INTO "movimientos_inventario" (
    "id", "tipo", "cantidad", "notas", "productoId", "ventaId", "usuarioId", "fecha", "creadoEn"
)
SELECT dv."id" || '-INV', 'VENTA'::"TipoMovimientoInventario", -dv."cantidad",
       'Venta histórica ' || v."codigo", dv."productoId", v."id", v."vendedorId", v."creadoEn"::date, v."creadoEn"
FROM "detalle_ventas" AS dv
JOIN "ventas" AS v ON v."id" = dv."ventaId"
WHERE dv."productoId" IS NOT NULL;
