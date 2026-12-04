import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ModulePage } from "@/components/module-page";
import { QuoteCreateDialog } from "@/components/transaction-create-dialogs";
import { QuotesTable } from "@/components/quotes-table";
import { limaToday } from "@/lib/caja-period";
import { prisma } from "@/lib/prisma";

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
    <ModulePage title="Cotizaciones" activeHref="/cotizaciones" subtitle="Elabora proformas, consulta cotizaciones y convierte las aceptadas en pedidos o ventas." toolbar={<QuoteCreateDialog clients={clients} products={products.map((product) => ({ ...product, precio: product.precio.toFixed(2) }))} today={limaToday()} />}>
      <div className="grid min-w-0 gap-4">
        <form className="grid grid-cols-1 items-end gap-3 rounded-xl border border-stone-200 bg-ivory p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-[minmax(220px,1.5fr)_repeat(2,minmax(150px,1fr))_auto]" method="get" action="/cotizaciones">
          <label className="grid min-w-0 gap-1.5 text-xs font-semibold text-stone-600">Cliente<select className="h-10 min-w-0 rounded-lg border border-stone-300 bg-white px-3 text-sm font-normal text-ink outline-none focus:border-sage focus:ring-2 focus:ring-sage/20" name="clienteId" defaultValue={clienteId}><option value="">Todos los clientes</option>{clients.map((client) => <option key={client.id} value={client.id}>{client.nombreRazonSocial}</option>)}</select></label>
          <label className="grid min-w-0 gap-1.5 text-xs font-semibold text-stone-600">Desde<input className="h-10 min-w-0 rounded-lg border border-stone-300 bg-white px-3 text-sm font-normal text-ink outline-none focus:border-sage focus:ring-2 focus:ring-sage/20" type="date" name="desde" defaultValue={desde} /></label>
          <label className="grid min-w-0 gap-1.5 text-xs font-semibold text-stone-600">Hasta<input className="h-10 min-w-0 rounded-lg border border-stone-300 bg-white px-3 text-sm font-normal text-ink outline-none focus:border-sage focus:ring-2 focus:ring-sage/20" type="date" name="hasta" defaultValue={hasta} /></label>
          <button className="inline-flex min-h-10 items-center justify-center rounded-lg bg-sage px-4 text-sm font-semibold text-white transition hover:bg-walnut focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2" type="submit">Filtrar</button>
        </form>
        {quotes.length ? <div className="overflow-x-auto rounded-xl border border-stone-200 bg-ivory shadow-sm"><QuotesTable quotes={quotes.map((quote) => ({ id: quote.id, codigo: quote.codigo, creadoEn: quote.creadoEn.toISOString(), cliente: quote.cliente.nombreRazonSocial, tipo: quote.tipo, detalles: quote.detalles, total: quote.total.toFixed(2), estado: quote.estado }))} /></div> : <div className="rounded-xl border border-dashed border-stone-300 bg-ivory p-8 text-center"><strong className="text-sm font-semibold text-ink">No hay cotizaciones para esos filtros.</strong><p className="mb-0 mt-2 text-sm text-muted">Elabora una cotización nueva para registrar una proforma.</p></div>}
      </div>
    </ModulePage>
  );
}
