import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { ModulePage } from "@/components/module-page";
import { ProductForm } from "@/components/product-form";
import { prisma } from "@/lib/prisma";

export const instant = false;

export default async function EditarProductoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== "ADMINISTRADOR") {
    redirect("/inicio");
  }

  const { id } = await params;
  const productRecord = await prisma.producto.findUnique({
    where: { id },
    select: {
      id: true,
      codigo: true,
      nombre: true,
      descripcion: true,
      caracteristicas: true,
      categoriaId: true,
      alto: true,
      ancho: true,
      profundidad: true,
      precio: true,
      stock: true,
      imagenUrl: true,
      imagenPublicId: true,
      imagenesUrl: true,
      imagenesPublicId: true,
      imagenesColor: true,
      colores: { select: { nombre: true, hex: true }, orderBy: { nombre: "asc" } },
    },
  });
  if (!productRecord) notFound();
  const categories = await prisma.categoriaProducto.findMany({ orderBy: { nombre: "asc" }, select: { id: true, nombre: true } });

  const product = {
    ...productRecord,
    alto: productRecord.alto?.toString() ?? null,
    ancho: productRecord.ancho?.toString() ?? null,
    profundidad: productRecord.profundidad?.toString() ?? null,
    precio: productRecord.precio.toString(),
  };

  return (
    <ModulePage
      title="Editar producto"
      activeHref="/productos"
      subtitle="Actualiza los datos del producto."
      toolbar={<a className="back-link" href="/productos">Volver a productos</a>}
    >
      <ProductForm product={product} categories={categories} />
    </ModulePage>
  );
}
