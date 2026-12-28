"use client";

import { useCallback, useEffect, useState } from "react";
import { ActionDialog } from "@/components/action-dialog";
import { getSaleReceiptAction } from "@/app/ventas/receipt-action";
import { amountInWords, receiptLineUnitValue, receiptTypeLabels, type ReceiptData } from "@/lib/sales-receipt";
import { clientDocumentLabel } from "@/lib/client-document";
import { firstNameOnly } from "@/lib/person-name";

function SaleReceiptPreview({ saleId }: { saleId: string }) {
  const [sale, setSale] = useState<ReceiptData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await getSaleReceiptAction(saleId);
      if (result.ok) setSale(result.sale);
      else setError(result.message);
    } catch {
      setError("No se pudo cargar el comprobante. Inténtalo nuevamente.");
    } finally {
      setLoading(false);
    }
  }, [saleId]);

  useEffect(() => { void load(); }, [load]);

  if (loading) return <div className="flex min-h-44 items-center justify-center gap-3 text-sm text-muted" role="status"><span className="size-5 animate-spin rounded-full border-2 border-line border-t-sage" /> Cargando comprobante…</div>;
  if (error || !sale) return <div className="flex min-h-44 flex-col items-center justify-center gap-3 text-center text-sm text-muted" role="alert"><p>{error || "No se pudo cargar el comprobante."}</p><button className="min-h-9 rounded-lg border border-[#d5dae0] bg-white px-3 font-semibold text-sage hover:bg-[#f3f4f6]" type="button" onClick={() => void load()}>Intentar nuevamente</button></div>;

  return (
    <div className="sale-preview-content grid gap-4">
      {!sale.empresa.ruc || !sale.empresa.direccion ? <p className="m-0 rounded-lg border border-[#eadcbf] bg-[#fbf3e4] p-3 text-xs text-[#8a6422]">Faltan datos del emisor. Puedes configurarlos en BUSINESS_RUC y BUSINESS_ADDRESS dentro de .env.</p> : null}
      <article className="sale-receipt-preview mx-auto w-full max-w-4xl rounded-card border border-line bg-white p-5 text-ink sm:p-8 print:max-w-none print:border-0 print:p-0">
        <header className="grid grid-cols-1 items-start gap-4 border-b-2 border-sage pb-4 sm:grid-cols-[1fr_285px]">
          <div className="grid content-start gap-2 text-sm"><span className="mb-1 text-base font-semibold uppercase">{sale.empresa.nombre}</span>{sale.empresa.direccion && <span>{sale.empresa.direccion}</span>}{sale.empresa.ubicacion && <span>{sale.empresa.ubicacion}</span>}</div>
          <div className="grid justify-items-center gap-1.5 border border-line p-3 text-center"><strong className="text-sm">{receiptTypeLabels[sale.tipoComprobante]?.toLocaleUpperCase("es-PE") ?? sale.tipoComprobante}</strong>{sale.empresa.ruc && <span className="text-xs">RUC: {sale.empresa.ruc}</span>}<b className="text-sm">{sale.codigo}</b><small className="text-[10px] text-muted">Comprobante interno de venta</small></div>
        </header>
        <section className="mt-5"><h2 className="mb-2 text-[11px] font-semibold uppercase tracking-[.08em] text-muted">Datos del cliente</h2><dl className="grid grid-cols-[minmax(110px,145px)_minmax(0,1fr)] gap-x-3 gap-y-2 text-xs"><dt>Fecha de emisión</dt><dd className="m-0">{new Intl.DateTimeFormat("es-PE", { dateStyle: "short", timeZone: "America/Lima" }).format(new Date(sale.creadoEn))}</dd><dt>Señor(es)</dt><dd className="m-0 break-words">{sale.cliente.nombreRazonSocial}</dd><dt>{sale.tipoComprobante === "FACTURA" ? "RUC" : clientDocumentLabel(sale.cliente.tipoDocumento)}</dt><dd className="m-0">{sale.cliente.numeroDocumento}</dd>{sale.tipoComprobante === "FACTURA" && <><dt>Contacto</dt><dd className="m-0">{sale.cliente.telefono}</dd></>}<dt>Atendido por</dt><dd className="m-0">{firstNameOnly(sale.vendedor)}</dd><dt>Tipo de moneda</dt><dd className="m-0">SOLES</dd></dl></section>
        <section className="mt-5"><h2 className="mb-2 text-[11px] font-semibold uppercase tracking-[.08em] text-muted">Detalle</h2><div className="overflow-x-auto"><table className="mt-3 w-full min-w-[680px] border-collapse text-xs"><thead><tr className="bg-sage text-left text-white"><th className="p-2">Cantidad</th><th className="p-2">Unidad</th><th className="p-2">Código</th><th className="p-2">Descripción</th><th className="p-2 text-right">Valor unitario</th><th className="p-2 text-right">Importe</th></tr></thead><tbody>{sale.detalles.map((line, index) => <tr className="border-b border-line" key={`${line.codigoProducto}-${index}`}><td className="p-2">{line.cantidad}</td><td className="p-2">UNIDAD</td><td className="p-2">{line.codigoProducto}</td><td className="p-2">{line.nombreProducto}{line.colorNombre && <small className="mt-1 block text-muted">Color: {line.colorNombre}</small>}</td><td className="whitespace-nowrap p-2 text-right">S/ {receiptLineUnitValue(line)}</td><td className="whitespace-nowrap p-2 text-right">S/ {line.total}</td></tr>)}</tbody></table></div></section>
        <div className="mt-5 grid items-end gap-4 sm:grid-cols-[minmax(200px,1fr)_minmax(270px,310px)]"><p className="m-0 text-xs font-semibold uppercase">{amountInWords(sale.total)}</p><dl className="ml-auto grid w-full max-w-sm gap-1 text-xs"><div className="flex justify-between gap-3 py-1"><dt>Sub total ventas</dt><dd className="m-0">S/ {(Number(sale.subtotal) + Number(sale.descuento)).toFixed(2)}</dd></div><div className="flex justify-between gap-3 py-1"><dt>Descuentos ({sale.descuentoPorcentaje}%)</dt><dd className="m-0">S/ {sale.descuento}</dd></div><div className="flex justify-between gap-3 py-1"><dt>Valor de venta</dt><dd className="m-0">S/ {sale.subtotal}</dd></div><div className="flex justify-between gap-3 py-1"><dt>IGV ({sale.tasaImpuesto}%)</dt><dd className="m-0">S/ {sale.impuesto}</dd></div><div className="flex justify-between gap-3 border-t border-sage pt-2 text-sm font-bold"><dt>Importe total</dt><dd className="m-0">S/ {sale.total}</dd></div></dl></div>
        {Number(sale.anticipoAplicado) > 0 && <dl className="ml-auto mt-4 grid w-full max-w-sm gap-2 border-t border-line pt-3 text-xs"><div className="flex justify-between gap-3"><dt>Adelanto previamente pagado {sale.pedidoCodigo ? `(${sale.pedidoCodigo}-ANT)` : ""}</dt><dd className="m-0">S/ {sale.anticipoAplicado}</dd></div><div className="flex justify-between gap-3"><dt>Saldo cancelado al entregar</dt><dd className="m-0">S/ {sale.saldoCobrado}</dd></div></dl>}
        <footer className="mt-7 border-t border-line pt-3 text-center text-xs">Gracias por su compra.</footer>
      </article>
      <div className="sale-preview-actions flex justify-end print:hidden"><button className="inline-flex min-h-10 items-center justify-center rounded-md bg-sage px-4 text-[13px] font-semibold text-white shadow-sm transition-colors hover:bg-sage-dark" type="button" onClick={() => window.print()}>Guardar como PDF</button></div>
    </div>
  );
}

export function SaleViewDialog({ saleId, codigo, open, onClose }: { saleId: string; codigo: string; open: boolean; onClose: () => void }) {
  return (
    <ActionDialog
      eyebrow=""
      title={codigo}
      description="Comprobante de venta"
      size="receipt"
      open={open}
      onOpenChange={(nextOpen) => { if (!nextOpen) onClose(); }}
    >
      {() => <SaleReceiptPreview saleId={saleId} />}
    </ActionDialog>
  );
}
