import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ModulePage } from "@/components/module-page";
import { ProductForm } from "@/components/product-form";
import { getNextProductCode } from "@/lib/product-code";
import { prisma } from "@/lib/prisma";

export const instant = false;

export default async function NuevoProductoPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== "ADMINISTRADOR" && session.user.role !== "VENDEDOR") {
    redirect("/inicio");
  }
  const suggestedCode = await getNextProductCode();
  const categories = await prisma.categoriaProducto.findMany({ orderBy: { nombre: "asc" }, select: { id: true, nombre: true } });

  return (
    <ModulePage
      title="Nuevo producto"
      activeHref="/productos"
      subtitle="Registra los datos del producto y sus colores disponibles."
      toolbar={<a className="back-link" href="/productos">Volver a productos</a>}
    >
      <ProductForm suggestedCode={suggestedCode} categories={categories} />
    </ModulePage>
  );
}
