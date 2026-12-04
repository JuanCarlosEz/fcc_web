import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { QuoteForm } from "@/components/quote-form";
import { ModulePage } from "@/components/module-page";
import { limaToday } from "@/lib/caja-period";
import { prisma } from "@/lib/prisma";

export const instant = false;

export default async function NuevaCotizacionPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (!["ADMINISTRADOR", "VENDEDOR"].includes(session.user.role)) redirect("/inicio");
  const [clients, products] = await Promise.all([
    prisma.cliente.findMany({ select: { id: true, nombreRazonSocial: true, tipoDocumento: true, numeroDocumento: true }, orderBy: { nombreRazonSocial: "asc" } }),
    prisma.producto.findMany({ where: { stock: { gt: 0 } }, select: { id: true, codigo: true, nombre: true, precio: true, stock: true, colores: { select: { id: true, nombre: true, stock: true }, orderBy: { nombre: "asc" } } }, orderBy: { nombre: "asc" } }),
  ]);
  return <ModulePage title="Nueva cotización" activeHref="/cotizaciones" subtitle="Registra la proforma con los datos del cliente, mueble y precio." toolbar={<Link className="rounded-lg px-3 py-2 text-sm font-semibold text-sage hover:bg-sage/5" href="/cotizaciones">Volver a cotizaciones</Link>}><QuoteForm clients={clients} products={products.map((product) => ({ ...product, precio: product.precio.toFixed(2) }))} today={limaToday()} /></ModulePage>;
}
