import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ModulePage } from "@/components/module-page";
import { QuoteCreateDialog } from "@/components/transaction-create-dialogs";
import { QuotesTable } from "@/components/quotes-table";
import { limaToday } from "@/lib/caja-period";
import { prisma } from "@/lib/prisma";
import { Plus } from "lucide-react";

export const instant = false;
const dateTime = (value: string, end = false) => new Date(`${value}T${end ? "23:59:59.999" : "00:00:00.000"}-05:00`);
const validDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(new Date(`${value}T00:00:00Z`).getTime());
const getOne = (value: string | string[] | undefined) => typeof value === "string" ? value : "";

export default async function CotizacionesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (!["ADMINISTRADOR", "VENDEDOR"].includes(session.user.role)) redirect("/inicio");
  const query = await searchParams;
  const clienteId = getOne(query.clienteId);
  const desde = getOne(query.desde);
  const hasta = getOne(query.hasta);
  const where = {
    ...(clienteId ? { clienteId } : {}),
    ...(validDate(desde) || validDate(hasta) ? { creadoEn: { ...(validDate(desde) ? { gte: dateTime(desde) } : {}), ...(validDate(hasta) ? { lte: dateTime(hasta, true) } : {}) } } : {}),
  };
  const [quotes, clients, products] = await Promise.all([
    prisma.cotizacion.findMany({ where, include: { cliente: { select: { nombreRazonSocial: true } }, detalles: { select: { nombreProducto: true, cantidad: true } } }, orderBy: { creadoEn: "desc" }, take: 200 }),
    prisma.cliente.findMany({ select: { id: true, nombreRazonSocial: true, tipoDocumento: true, numeroDocumento: true }, orderBy: { nombreRazonSocial: "asc" } }),
    prisma.producto.findMany({ where: { stock: { gt: 0 } }, select: { id: true, codigo: true, nombre: true, precio: true, stock: true, colores: { select: { id: true, nombre: true, stock: true }, orderBy: { nombre: "asc" } } }, orderBy: { nombre: "asc" } }),
  ]);

  return (
    <ModulePage title="Gestión de cotizaciones" activeHref="/cotizaciones" toolbar={<QuoteCreateDialog clients={clients} products={products.map((product) => ({ ...product, precio: product.precio.toFixed(2) }))} today={limaToday()} triggerContent={<><Plus className="size-4" aria-hidden="true" /> Nueva cotización</>} />}>
      <QuotesTable quotes={quotes.map((quote) => ({ id: quote.id, codigo: quote.codigo, creadoEn: quote.creadoEn.toISOString(), cliente: quote.cliente.nombreRazonSocial, tipo: quote.tipo, detalles: quote.detalles, total: quote.total.toFixed(2), estado: quote.estado }))} />
    </ModulePage>
  );
}