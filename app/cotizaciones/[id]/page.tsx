import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { ModulePage } from "@/components/module-page";
import { QuoteActions, QuotePrintButton } from "@/components/quote-actions";
import { prisma } from "@/lib/prisma";
import { clientDocumentLabel } from "@/lib/client-document";

export const instant = false;
const statusLabels: Record<string, string> = { ELABORADA: "Elaborada", ACEPTADA: "Aceptada", CONVERTIDA: "Convertida" };

export default async function CotizacionDetallePage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (!["ADMINISTRADOR", "VENDEDOR"].includes(session.user.role)) redirect("/inicio");
  const { id } = await params;
  const quote = await prisma.cotizacion.findUnique({ where: { id }, include: { cliente: true, vendedor: { select: { nombre: true, apellidos: true } }, detalles: { orderBy: { nombreProducto: "asc" } }, venta: { select: { id: true } }, pedido: { select: { id: true } } } });
  if (!quote) notFound();
  const atendio = quote.vendedor.nombre.trim().split(/\s+/)[0] || quote.vendedor.nombre;
  const convertedId = quote.tipo === "PEDIDO" ? quote.pedido?.id ?? null : quote.venta?.id ?? null;
  return (
    <ModulePage title="Proforma de cotización" activeHref="/cotizaciones" subtitle="Revisa los datos antes de imprimir o registrar la respuesta del cliente." toolbar={<Link className="rounded-lg px-3 py-2 text-sm font-semibold text-sage hover:bg-sage/5" href="/cotizaciones">Volver a cotizaciones</Link>}>
      <div className="grid gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3"><QuotePrintButton /><span className={`inline-flex rounded-full px-3 py-1.5 text-xs font-semibold ${quote.estado === "ACEPTADA" ? "bg-amber-100 text-amber-800" : quote.estado === "CONVERTIDA" ? "bg-emerald-100 text-emerald-800" : "bg-sky-100 text-sky-800"}`}>{statusLabels[quote.estado] ?? quote.estado}</span></div>
        <article className="mx-auto w-full max-w-4xl rounded-xl border border-stone-200 bg-white p-5 shadow-sm sm:p-8 print:max-w-none print:border-0 print:shadow-none">
          <header className="flex flex-wrap justify-between gap-4 border-b-2 border-sage pb-4"><div><span className="font-serif text-xl font-bold text-sage">Mueblería</span><p className="mb-1 mt-2 text-sm font-medium text-ink">Proforma de cotización</p><small className="text-xs text-muted">Documento referencial · No constituye comprobante de pago</small></div><div className="grid content-start gap-1 text-right"><strong className="text-sm text-ink">{quote.codigo}</strong><span className="text-xs text-muted">{new Intl.DateTimeFormat("es-PE", { dateStyle: "long", timeStyle: "short", timeZone: "America/Lima" }).format(quote.creadoEn)}</span></div></header>
          <section className="mt-5"><h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-stone-600">Cliente</h2><div className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2"><strong className="text-ink">{quote.cliente.nombreRazonSocial}</strong><span>{clientDocumentLabel(quote.cliente.tipoDocumento)}: {quote.cliente.numeroDocumento}</span><span>Teléfono: {quote.cliente.telefono}</span><span>Atendió: {atendio}</span></div></section>
          <section className="mt-5"><h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-stone-600">Tipo de atención</h2><div className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2"><strong className="text-ink">{quote.tipo === "TIENDA" ? "Mueble disponible en tienda" : "Pedido de mueble a medida"}</strong>{quote.fechaEntrega && <span>Fecha acordada de entrega: {new Intl.DateTimeFormat("es-PE", { dateStyle: "long", timeZone: "America/Lima" }).format(quote.fechaEntrega)}</span>}{quote.especificaciones && <p className="m-0 whitespace-pre-wrap sm:col-span-2">{quote.especificaciones}</p>}{quote.imagenReferenciaUrl && <div className="sm:col-span-2"><span className="mb-2 block text-xs font-semibold text-muted">Imagen referencial</span><img className="max-h-72 max-w-full rounded-lg border border-stone-200 object-contain" src={quote.imagenReferenciaUrl} alt={`Imagen referencial de ${quote.detalles[0]?.nombreProducto ?? "mueble a medida"}`} /></div>}</div></section>
          <section className="mt-6"><h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-stone-600">Detalle cotizado</h2><div className="overflow-x-auto"><table className="w-full min-w-[600px] border-collapse text-sm"><thead><tr className="border-b border-stone-200 bg-stone-50 text-left text-[10px] uppercase tracking-wider text-muted"><th className="px-2 py-2">Código</th><th className="px-2 py-2">Mueble / producto</th><th className="px-2 py-2 text-right">Cant.</th><th className="px-2 py-2 text-right">Precio unitario</th><th className="px-2 py-2 text-right">Importe</th></tr></thead><tbody>{quote.detalles.map((line) => <tr className="border-b border-stone-100 last:border-0" key={line.id}><td className="px-2 py-3 text-xs text-muted">{line.codigoProducto}</td><td className="px-2 py-3 font-medium text-ink">{line.nombreProducto}{line.colorNombre && <small className="mt-1 block font-normal text-muted">Color: {line.colorNombre}</small>}</td><td className="px-2 py-3 text-right">{line.cantidad}</td><td className="whitespace-nowrap px-2 py-3 text-right">S/ {line.precioUnitario.toFixed(2)}</td><td className="whitespace-nowrap px-2 py-3 text-right font-semibold">S/ {line.total.toFixed(2)}</td></tr>)}</tbody></table></div></section>
          <dl className="ml-auto mt-4 w-full max-w-xs divide-y divide-stone-100 text-sm"><div className="flex justify-between gap-3 py-2 text-stone-600"><dt>Subtotal</dt><dd className="m-0">S/ {quote.subtotal.toFixed(2)}</dd></div><div className="flex justify-between gap-3 py-2 text-stone-600"><dt>IGV ({quote.tasaImpuesto.toFixed(2)} %)</dt><dd className="m-0">S/ {quote.impuesto.toFixed(2)}</dd></div><div className="flex justify-between gap-3 border-t-2 border-sage py-3 text-base font-bold text-sage"><dt>Total cotizado</dt><dd className="m-0">S/ {quote.total.toFixed(2)}</dd></div></dl>
          {quote.tipo === "PEDIDO" && <p className="mt-5 rounded-lg bg-oak/20 p-3 text-xs text-stone-700">Al aceptar y convertir esta cotización en pedido se registrará el adelanto del 50 % y el saldo pendiente.</p>}
          <footer className="mt-6 border-t border-stone-200 pt-3 text-center text-xs text-muted">Esta cotización es válida por 15 días a partir de su elaboración.</footer>
        </article>
        <QuoteActions id={quote.id} tipo={quote.tipo} estado={quote.estado} destinoId={convertedId} />
      </div>
    </ModulePage>
  );
}
