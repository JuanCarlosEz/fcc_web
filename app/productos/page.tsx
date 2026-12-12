import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ModulePage } from "@/components/module-page";
import { ProductsTable } from "@/components/products-table";
import { ProductCreateDialog } from "@/components/product-form-dialog";
import { getNextProductCode } from "@/lib/product-code";
import { prisma } from "@/lib/prisma";

export const instant = false;

export default async function ProductosPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== "ADMINISTRADOR" && session.user.role !== "VENDEDOR") {
    redirect("/inicio");
  }

  const [productRecords, categories, suggestedCode] = await Promise.all([
    prisma.producto.findMany({
      select: {
        id: true,
        codigo: true,
        nombre: true,
        descripcion: true,
        caracteristicas: true,
        categoriaId: true,
        categoria: { select: { nombre: true } },
        precio: true,
        stock: true,
        ancho: true,
        alto: true,
        profundidad: true,
        imagenUrl: true,
        imagenPublicId: true,
        imagenesUrl: true,
        imagenesPublicId: true,
        colores: {
          select: { nombre: true },
          orderBy: { nombre: "asc" },
        },
      },
      orderBy: { nombre: "asc" },
    }),
    prisma.categoriaProducto.findMany({ orderBy: { nombre: "asc" }, select: { id: true, nombre: true } }),
    getNextProductCode(),
  ]);

  const products = productRecords.map((product) => ({
    ...product,
    precio: product.precio.toFixed(2),
    ancho: product.ancho?.toString() ?? null,
    alto: product.alto?.toString() ?? null,
    profundidad: product.profundidad?.toString() ?? null,
    categoria: product.categoria.nombre,
  }));

  return (
    <ModulePage
      title="Productos"
      activeHref="/productos"
      subtitle="Administra las características, colores y precios del catálogo."
      toolbar={session.user.role === "ADMINISTRADOR" ? <ProductCreateDialog suggestedCode={suggestedCode} categories={categories} /> : undefined}
    >
      <ProductsTable products={products} categories={categories} isAdmin={session.user.role === "ADMINISTRADOR"} />
    </ModulePage>
  );
}
