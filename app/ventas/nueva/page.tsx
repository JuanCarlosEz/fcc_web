import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ModulePage } from "@/components/module-page";
import { SaleForm } from "@/components/sale-form";
import { prisma } from "@/lib/prisma";

export const instant = false;

export default async function NuevaVentaPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (!["ADMINISTRADOR", "VENDEDOR"].includes(session.user.role)) redirect("/inicio");

  const [clients, products] = await Promise.all([
    prisma.cliente.findMany({
      orderBy: { nombreRazonSocial: "asc" },
      select: { id: true, nombreRazonSocial: true, tipoDocumento: true, numeroDocumento: true },
    }),
    prisma.producto.findMany({
      where: { stock: { gt: 0 } },
      orderBy: { nombre: "asc" },
      select: { id: true, codigo: true, nombre: true, precio: true, stock: true, colores: { select: { id: true, nombre: true, stock: true }, orderBy: { nombre: "asc" } } },
    }),
  ]);

  return (
    <ModulePage
      title="Registrar venta"
      activeHref="/ventas"
      subtitle="Selecciona al cliente, agrega productos y confirma las cantidades."
      toolbar={<a className="rounded-lg px-3 py-2 text-sm font-semibold text-sage hover:bg-sage/5" href="/ventas">Volver a ventas</a>}
    >
      <SaleForm
        clients={clients}
        products={products.map((product) => ({ ...product, precio: product.precio.toFixed(2) }))}
      />
    </ModulePage>
  );
}
