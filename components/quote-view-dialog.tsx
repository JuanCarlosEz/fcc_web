"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { getCotizacionDetailAction, type QuoteDetailPreview } from "@/app/cotizaciones/actions";
import { ActionDialog } from "@/components/action-dialog";
import { QuoteActions } from "@/components/quote-actions";
import { clientDocumentLabel } from "@/lib/client-document";
import { getSaleReceiptAction } from "@/app/ventas/receipt-action";
import { receiptLineUnitValue, receiptTypeLabels, type ReceiptData } from "@/lib/sales-receipt";
import { firstNameOnly } from "@/lib/person-name";

const statusLabels: Record<string, string> = { ELABORADA: "Elaborada", ACEPTADA: "Aceptada", CONVERTIDA: "Convertida", RECHAZADA: "Rechazada" };

function formatDate(value: string, dateOnly = false) {
  const date = new Date(dateOnly ? `${value.slice(0, 10)}T12:00:00Z` : value);
  return new Intl.DateTimeFormat("es-PE", { dateStyle: dateOnly ? "long" : "medium", ...(dateOnly ? {} : { timeStyle: "short" }), timeZone: "America/Lima" }).format(date);
}

function ConvertedSaleDetails({ saleId }: { saleId: string }) {
  const [sale, setSale] = useState<ReceiptData | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let cancelled = false;
    void getSaleReceiptAction(saleId).then((result) => {
      if (cancelled) return;
      if (result.ok) setSale(result.sale);
      else setError(result.message);
    }).catch(() => {
      if (!cancelled) setError("No se pudo cargar el detalle de la venta.");
    });
    return () => { cancelled = true; };
  }, [saleId]);

  if (error) return <p className="m-0 border-t border-stone-200 pt-4 text-sm text-red-700" role="alert">{error}</p>;
  if (!sale) return <p className="m-0 border-t border-stone-200 pt-4 text-sm text-muted" role="status">Cargando detalle de la venta…</p>;

  return <section className="quote-converted-sale mt-5 grid gap-3 border-t border-stone-200 pt-5" aria-labelledby="quote-converted-sale-title">
    <header className="flex flex-wrap items-start justify-between gap-2"><div><h2 id="quote-converted-sale-title" className="m-0 text-base font-semibold text-ink">Detalle de la venta generada</h2><p className="mb-0 mt-1 text-sm text-muted">{sale.codigo} · {receiptTypeLabels[sale.tipoComprobante] ?? sale.tipoComprobante}</p></div><strong className="text-lg text-sage">S/ {sale.total}</strong></header>
    <dl className="grid grid-cols-1 gap-x-4 gap-y-2 rounded-lg bg-stone-50 p-3 text-sm sm:grid-cols-2"><dt className="text-muted">Cliente</dt><dd className="m-0 font-medium text-ink">{sale.cliente.nombreRazonSocial}</dd><dt className="text-muted">Atendió</dt><dd className="m-0">{firstNameOnly(sale.vendedor)}</dd><dt className="text-muted">Fecha</dt><dd className="m-0">{new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeZone: "America/Lima" }).format(new Date(sale.creadoEn))}</dd></dl>
    <div className="overflow-x-auto"><table className="w-full min-w-[560px] border-collapse text-xs"><thead><tr className="border-b border-stone-200 bg-stone-50 text-left text-[10px] uppercase tracking-wider text-muted"><th className="p-2">Código</th><th className="p-2">Producto</th><th className="p-2 text-right">Cantidad</th><th className="p-2 text-right">Precio unitario</th><th className="p-2 text-right">Importe</th></tr></thead><tbody>{sale.detalles.map((line, index) => <tr className="border-b border-stone-100 last:border-0" key={`${line.codigoProducto}-${index}`}><td className="p-2">{line.codigoProducto}</td><td className="p-2">{line.nombreProducto}{line.colorNombre && <small className="mt-1 block text-muted">Color: {line.colorNombre}</small>}</td><td className="p-2 text-right">{line.cantidad}</td><td className="whitespace-nowrap p-2 text-right">S/ {receiptLineUnitValue(line)}</td><td className="whitespace-nowrap p-2 text-right font-semibold">S/ {line.total}</td></tr>)}</tbody></table></div>
    <p className="m-0 text-right text-sm font-semibold text-ink">Total de venta: S/ {sale.total}</p>
  </section>;
}

function QuotePreview({ quoteId }: { quoteId: string }) {
  const [quote, setQuote] = useState<QuoteDetailPreview | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await getCotizacionDetailAction(quoteId);
      if (result.ok) setQuote(result.quote);
      else setError(result.message);
    } catch {
      setError("No se pudo cargar la cotización. Inténtalo nuevamente.");
    } finally {
      setLoading(false);
    }
  }, [quoteId]);

  useEffect(() => { void load(); }, [load]);

  if (loading) return <div className="flex min-h-44 items-center justify-center gap-3 text-sm text-muted" role="status"><span className="size-5 animate-spin rounded-full border-2 border-stone-200 border-t-sage" /> Cargando cotización…</div>;
  if (error || !quote) return <div className="flex min-h-44 flex-col items-center justify-center gap-3 text-center text-sm text-muted" role="alert"><p>{error || "No se encontró la cotización."}</p><button className="min-h-9 rounded-lg border border-stone-300 bg-white px-3 font-semibold text-sage hover:bg-sage/5" type="button" onClick={() => void load()}>Intentar nuevamente</button></div>;

  const convertedId = quote.destinoId;
  return (
    <div className="grid gap-4">
      <style>{`
        @media print {
          body.printing-quote-modal * { visibility: hidden !important; }
          body.printing-quote-modal .action-dialog-backdrop {
            position: absolute !important;
            inset: 0 !important;
            display: block !important;
            overflow: visible !important;
            padding: 0 !important;
            background: #fff !important;
            backdrop-filter: none !important;
            animation: none !important;
            visibility: visible !important;
          }
          body.printing-quote-modal .action-dialog {
            position: static !important;
            width: 100% !important;
            max-height: none !important;
            overflow: visible !important;
            border: 0 !important;
            border-radius: 0 !important;
            box-shadow: none !important;
            animation: none !important;
          }
          body.printing-quote-modal .action-dialog-header,
          body.printing-quote-modal .quote-actions,
          body.printing-quote-modal .quote-preview-actions { display: none !important; }
          body.printing-quote-modal .action-dialog-body { overflow: visible !important; padding: 0 !important; }
          body.printing-quote-modal .action-dialog-backdrop .quote-modal-document,
          body.printing-quote-modal .action-dialog-backdrop .quote-modal-document * { visibility: visible !important; }
          body.printing-quote-modal .quote-modal-document {
            position: absolute !important;
            top: 0 !important;
            left: 0 !important;
            width: 100% !important;
            max-width: none !important;
            margin: 0 !important;
            padding: 0 !important;
            border: 0 !important;
            box-shadow: none !important;
          }
          body.printing-quote-modal { background: #fff !important; }
        }
      `}</style>
      <div className="flex flex-wrap items-center justify-end gap-3 print:hidden">
        <button className="inline-flex min-h-10 items-center justify-center rounded-lg bg-sage px-4 text-sm font-semibold text-white transition hover:bg-walnut focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2" type="button" onClick={() => { document.body.classList.add("printing-quote-modal"); window.print(); }}>Descargar PDF</button>
        <span className={`inline-flex rounded-full px-3 py-1.5 text-xs font-semibold ${quote.estado === "ACEPTADA" ? "bg-amber-100 text-amber-800" : quote.estado === "CONVERTIDA" ? "bg-emerald-100 text-emerald-800" : quote.estado === "RECHAZADA" ? "bg-red-100 text-red-800" : "bg-sky-100 text-sky-800"}`}>{statusLabels[quote.estado] ?? quote.estado}</span>
      </div>
      <article className="quote-modal-document mx-auto w-full max-w-4xl rounded-xl border border-stone-200 bg-white p-5 shadow-sm sm:p-8 print:max-w-none print:border-0 print:shadow-none">
        <header className="flex flex-wrap justify-between gap-4 border-b-2 border-sage pb-4"><div><span className="font-serif text-xl font-bold text-sage">Mueblería</span><p className="mb-1 mt-2 text-sm font-medium text-ink">Proforma de cotización</p><small className="text-xs text-muted">Documento referencial · No constituye comprobante de pago</small></div><div className="grid content-start gap-1 text-right"><strong className="text-sm text-ink">{quote.codigo}</strong><span className="text-xs text-muted">{formatDate(quote.creadoEn)}</span></div></header>
        <section className="mt-5"><h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-stone-600">Cliente</h2><div className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2"><strong className="text-ink">{quote.cliente.nombreRazonSocial}</strong><span>{clientDocumentLabel(quote.cliente.tipoDocumento)}: {quote.cliente.numeroDocumento}</span><span>Teléfono: {quote.cliente.telefono}</span><span>Atendió: {quote.vendedor}</span></div></section>
        <section className="mt-5"><h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-stone-600">Tipo de atención</h2><div className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2"><strong className="text-ink">{quote.tipo === "TIENDA" ? "Mueble disponible en tienda" : "Pedido de mueble a medida"}</strong>{quote.fechaEntrega && <span>Fecha acordada de entrega: {formatDate(quote.fechaEntrega, true)}</span>}{quote.especificaciones && <p className="m-0 whitespace-pre-wrap sm:col-span-2">{quote.especificaciones}</p>}</div></section>
        <section className="mt-6"><h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-stone-600">Detalle cotizado</h2><div className="overflow-x-auto"><table className="w-full min-w-[600px] border-collapse text-sm"><thead><tr className="border-b border-stone-200 bg-stone-50 text-left text-[10px] uppercase tracking-wider text-muted"><th className="px-2 py-2">Código</th><th className="px-2 py-2">Mueble / producto</th><th className="px-2 py-2 text-right">Cant.</th><th className="px-2 py-2 text-right">Precio unitario</th><th className="px-2 py-2 text-right">Importe</th></tr></thead><tbody>{quote.detalles.map((line) => <tr className="border-b border-stone-100 last:border-0" key={line.id}><td className="px-2 py-3 text-xs text-muted">{line.codigoProducto}</td><td className="px-2 py-3 font-medium text-ink">{line.nombreProducto}{line.colorNombre && <small className="mt-1 block font-normal text-muted">Color: {line.colorNombre}</small>}</td><td className="px-2 py-3 text-right">{line.cantidad}</td><td className="whitespace-nowrap px-2 py-3 text-right">S/ {line.precioUnitario}</td><td className="whitespace-nowrap px-2 py-3 text-right font-semibold">S/ {line.total}</td></tr>)}</tbody></table></div></section>
        <dl className="ml-auto mt-4 w-full max-w-xs divide-y divide-stone-100 text-sm"><div className="flex justify-between gap-3 py-2 text-stone-600"><dt>Subtotal</dt><dd className="m-0">S/ {quote.subtotal}</dd></div><div className="flex justify-between gap-3 py-2 text-stone-600"><dt>IGV ({quote.tasaImpuesto} %)</dt><dd className="m-0">S/ {quote.impuesto}</dd></div><div className="flex justify-between gap-3 border-t-2 border-sage py-3 text-base font-bold text-sage"><dt>Total cotizado</dt><dd className="m-0">S/ {quote.total}</dd></div></dl>
        {quote.tipo === "PEDIDO" && <p className="mt-5 rounded-lg bg-oak/20 p-3 text-xs text-stone-700">Al aceptar y convertir esta cotización en pedido se registrará el adelanto del 50 % y el saldo pendiente.</p>}
        <footer className="mt-6 border-t border-stone-200 pt-3 text-center text-xs text-muted">Esta cotización es válida por 15 días a partir de su elaboración.</footer>
      </article>
      <QuoteActions id={quote.id} tipo={quote.tipo} estado={quote.estado} destinoId={convertedId} />
      {quote.estado === "CONVERTIDA" && quote.tipo === "TIENDA" && convertedId && <ConvertedSaleDetails saleId={convertedId} />}
      {quote.estado === "CONVERTIDA" && quote.tipo === "PEDIDO" && convertedId && <div className="rounded-xl border border-stone-200 bg-white p-4 text-sm"><p className="m-0 font-semibold text-ink">La cotización se convirtió en pedido.</p><Link className="mt-2 inline-flex font-semibold text-sage hover:underline" href={`/pedidos/${convertedId}`}>Consultar pedido generado</Link></div>}
    </div>
  );
}

export function QuoteViewDialog({ quoteId, codigo, open, onClose }: { quoteId: string; codigo: string; open: boolean; onClose: () => void }) {
  return (
    <ActionDialog
      eyebrow="Proforma de cotización"
      title={codigo}
      description="Consulta la información del cliente, el detalle cotizado y los importes."
      size="wide"
      open={open}
      onOpenChange={(nextOpen) => { if (!nextOpen) onClose(); }}
    >
      {() => <QuotePreview key={quoteId} quoteId={quoteId} />}
    </ActionDialog>
  );
}
