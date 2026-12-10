import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { ModulePage } from "@/components/module-page";
import { prisma } from "@/lib/prisma";
import { clientDocumentLabel } from "@/lib/client-document";
import { Prisma } from "@/src/generated/prisma/client";

export const instant = false;

const receiptLabels: Record<string, string> = {
  NOTA_VENTA: "Nota de venta",
  BOLETA: "Boleta",
  FACTURA: "Factura",
};

export default async function HistorialComprasClientePage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (!["ADMINISTRADOR", "VENDEDOR"].includes(session.user.role)) redirect("/inicio");

  const { id } = await params;
  const client = await prisma.cliente.findUnique({
    where: { id },
    select: { id: true, nombreRazonSocial: true, tipoDocumento: true, numeroDocumento: true, telefono: true },
  });
  if (!client) notFound();

  const sales = await prisma.venta.findMany({
    where: { clienteId: client.id },
    orderBy: { creadoEn: "desc" },
    select: {
      id: true,
      codigo: true,
      tipoComprobante: true,
      creadoEn: true,
      subtotal: true,
      descuento: true,
      impuesto: true,
      total: true,
      vendedor: { select: { nombre: true, apellidos: true } },
      detalles: { select: { codigoProducto: true, nombreProducto: true, cantidad: true, total: true }, orderBy: { nombreProducto: "asc" } },
    },
  });

  const totalComprado = sales.reduce((sum, sale) => sum.plus(sale.total), new Prisma.Decimal(0));

  return (
    <ModulePage
      title="Historial de compras"
      activeHref="/clientes"
      subtitle={`Compras asociadas a ${client.nombreRazonSocial}.`}
      toolbar={<Link className="back-link" href="/clientes">Volver a clientes</Link>}
    >
      <div className="client-history-summary mb-4 grid grid-cols-1 gap-3 md:grid-cols-[2fr_1fr_1fr]">
        <div className="grid min-w-0 content-center gap-1 rounded-xl border border-stone-200 bg-white p-4"><span className="text-xs text-muted">Cliente</span><strong className="break-words text-base text-ink">{client.nombreRazonSocial}</strong><small className="text-xs text-muted">{clientDocumentLabel(client.tipoDocumento)}: {client.numeroDocumento} · {client.telefono}</small></div>
        <div className="grid content-center gap-1 rounded-xl border border-stone-200 bg-white p-4"><span className="text-xs text-muted">Compras registradas</span><strong className="text-xl text-ink">{sales.length}</strong></div>
        <div className="grid content-center gap-1 rounded-xl border border-stone-200 bg-white p-4"><span className="text-xs text-muted">Total comprado</span><strong className="text-xl text-ink">S/ {totalComprado.toFixed(2)}</strong></div>
      </div>

      {sales.length === 0 ? (
        <div className="clients-empty-state rounded-xl border border-dashed border-stone-300 bg-white p-8 text-center"><strong className="text-sm text-ink">Este cliente aún no tiene compras.</strong><p className="mt-2 text-sm text-muted">Cuando registres una venta asociada, aparecerá en este historial.</p></div>
      ) : (
        <div className="client-purchase-history grid gap-3">
          {sales.map((sale) => (
            <article className="client-purchase-card overflow-hidden rounded-xl border border-stone-200 bg-white" key={sale.id}>
              <header className="client-purchase-header flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 bg-stone-50 px-4 py-3">
                <div className="flex flex-wrap items-center gap-2"><strong className="font-mono text-sm text-ink">{sale.codigo}</strong><span className="rounded-full bg-sage/10 px-2.5 py-1 text-xs font-medium text-sage">{receiptLabels[sale.tipoComprobante] ?? sale.tipoComprobante}</span></div>
                <time className="text-xs text-muted" dateTime={sale.creadoEn.toISOString()}>{new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Lima" }).format(sale.creadoEn)}</time>
              </header>
              <ul className="client-purchase-items m-0 grid list-none gap-2 px-4 py-3">
                {sale.detalles.map((item, index) => <li className="flex flex-wrap items-center justify-between gap-2 text-sm text-stone-700" key={`${item.codigoProducto}-${index}`}><span>{item.nombreProducto} <small className="text-xs text-muted">({item.codigoProducto}) × {item.cantidad}</small></span><strong className="text-ink">S/ {item.total.toFixed(2)}</strong></li>)}
              </ul>
              <footer className="client-purchase-footer flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 px-4 py-3">
                <span className="text-xs text-muted">Atendió: {`${sale.vendedor.nombre} ${sale.vendedor.apellidos}`.trim()}</span>
                <strong className="text-sm text-ink">Total: S/ {sale.total.toFixed(2)}</strong>
                <div className="flex flex-wrap gap-2"><Link className="inline-flex min-h-9 items-center rounded-md border border-stone-300 bg-white px-3 text-xs font-medium text-stone-700 transition hover:bg-stone-50" href={`/ventas/${sale.id}`}>Ver comprobante</Link><a className="inline-flex min-h-9 items-center rounded-md bg-sage px-3 text-xs font-medium text-white transition hover:bg-walnut" href={`/ventas/${sale.id}/comprobante`}>Descargar</a></div>
              </footer>
            </article>
          ))}
        </div>
      )}
    </ModulePage>
  );
}
