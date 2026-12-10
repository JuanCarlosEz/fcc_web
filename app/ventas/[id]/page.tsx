import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { ModulePage } from "@/components/module-page";
import { ReceiptActions } from "@/components/receipt-actions";
import { prisma } from "@/lib/prisma";
import { clientDocumentLabel } from "@/lib/client-document";
import { firstNameOnly } from "@/lib/person-name";
import { getReceiptCompanyInfo } from "@/lib/receipt-company";
import { amountInWords, receiptLineUnitValue, receiptTypeLabels, type ReceiptData } from "@/lib/sales-receipt";

export const instant = false;

export default async function SaleReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (!["ADMINISTRADOR", "VENDEDOR"].includes(session.user.role)) redirect("/inicio");
  const { id } = await params;
  const venta = await prisma.venta.findUnique({
    where: { id },
    include: {
      cliente: { select: { nombreRazonSocial: true, tipoDocumento: true, numeroDocumento: true, telefono: true } },
      vendedor: { select: { nombre: true, apellidos: true } },
      detalles: { orderBy: { nombreProducto: "asc" } },
      pedido: { select: { codigo: true } },
    },
  });
  if (!venta) notFound();

  const sale: ReceiptData = {
    codigo: venta.codigo,
    tipoComprobante: venta.tipoComprobante,
    creadoEn: venta.creadoEn.toISOString(),
    empresa: getReceiptCompanyInfo(),
    cliente: venta.cliente,
    vendedor: `${venta.vendedor.nombre} ${venta.vendedor.apellidos}`.trim(),
    subtotal: venta.subtotal.toFixed(2),
    descuentoPorcentaje: venta.descuentoPorcentaje.toFixed(2),
    descuento: venta.descuento.toFixed(2),
    tasaImpuesto: venta.tasaImpuesto.toFixed(2),
    impuesto: venta.impuesto.toFixed(2),
    total: venta.total.toFixed(2),
    anticipoAplicado: venta.anticipoAplicado.toFixed(2),
    saldoCobrado: venta.saldoCobrado.toFixed(2),
    pedidoCodigo: venta.pedido?.codigo ?? null,
    detalles: venta.detalles.map((line) => ({
      codigoProducto: line.codigoProducto,
      nombreProducto: line.nombreProducto,
      colorNombre: line.colorNombre,
      cantidad: line.cantidad,
      precioUnitario: line.precioUnitario.toFixed(2),
      subtotal: line.subtotal.toFixed(2),
      descuento: line.descuento.toFixed(2),
      impuesto: line.impuesto.toFixed(2),
      total: line.total.toFixed(2),
    })),
  };

  return (
      <ModulePage title="Comprobante de venta" activeHref="/ventas" subtitle="Consulta, imprime o descarga este formato de comprobante." toolbar={<Link className="rounded-lg px-3 py-2 text-sm font-semibold text-sage hover:bg-sage/5" href="/ventas">Volver a ventas</Link>}>
      <ReceiptActions sale={sale} />
      {(!sale.empresa.ruc || !sale.empresa.direccion) && <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">Para completar los datos del emisor, configura BUSINESS_RUC y BUSINESS_ADDRESS en tu archivo .env.</p>}
      <article className="mx-auto w-full max-w-4xl rounded-lg border border-stone-300 bg-white p-5 text-stone-900 sm:p-8 print:max-w-none print:border-0 print:p-0">
        <header className="grid grid-cols-1 items-start gap-4 border-b-2 border-stone-900 pb-4 sm:grid-cols-[1fr_285px]">
          <div className="grid content-start gap-2 text-sm"><span className="mb-1 text-base font-semibold uppercase">{sale.empresa.nombre}</span>{sale.empresa.direccion && <span>{sale.empresa.direccion}</span>}{sale.empresa.ubicacion && <span>{sale.empresa.ubicacion}</span>}</div>
          <div className="grid justify-items-center gap-1.5 border border-stone-500 p-3 text-center"><strong className="text-sm">{receiptTypeLabels[sale.tipoComprobante].toLocaleUpperCase("es-PE")}</strong>{sale.empresa.ruc && <span className="text-xs">RUC: {sale.empresa.ruc}</span>}<b className="text-sm">{sale.codigo}</b><small className="text-[10px] text-stone-500"></small></div>
        </header>
        <section className="mt-5">
          <h2 className="mb-2 text-xs font-bold uppercase">Datos del cliente</h2>
          <dl className="grid grid-cols-[minmax(110px,145px)_minmax(0,1fr)] gap-x-3 gap-y-2 text-xs"><dt>Fecha de emisión</dt><dd className="m-0">{new Intl.DateTimeFormat("es-PE", { dateStyle: "short", timeZone: "America/Lima" }).format(new Date(sale.creadoEn))}</dd><dt>Señor(es)</dt><dd className="m-0 break-words">{sale.cliente.nombreRazonSocial}</dd><dt>{sale.tipoComprobante === "FACTURA" ? "RUC" : clientDocumentLabel(sale.cliente.tipoDocumento)}</dt><dd className="m-0">{sale.cliente.numeroDocumento}</dd>{sale.tipoComprobante === "FACTURA" && <><dt>Contacto</dt><dd className="m-0">{sale.cliente.telefono}</dd></>}<dt>Atendido por</dt><dd className="m-0">{firstNameOnly(sale.vendedor)}</dd><dt>Tipo de moneda</dt><dd className="m-0">SOLES</dd></dl>
        </section>
        <section className="mt-5">
          <h2 className="mb-2 text-xs font-bold uppercase">Detalle</h2>
          <div className="overflow-x-auto"><table className="mt-3 w-full min-w-[680px] border-collapse text-xs"><thead><tr className="bg-stone-900 text-left text-white"><th className="p-2">Cantidad</th><th className="p-2">Unidad</th><th className="p-2">Código</th><th className="p-2">Descripción</th><th className="p-2 text-right">Valor unitario</th><th className="p-2 text-right">Importe</th></tr></thead><tbody>
            {sale.detalles.map((line, index) => <tr className="border-b border-stone-200" key={`${line.codigoProducto}-${index}`}><td className="p-2">{line.cantidad}</td><td className="p-2">UNIDAD</td><td className="p-2">{line.codigoProducto}</td><td className="p-2">{line.nombreProducto}{line.colorNombre && <small className="mt-1 block text-stone-500">Color: {line.colorNombre}</small>}</td><td className="whitespace-nowrap p-2 text-right">S/ {receiptLineUnitValue(line)}</td><td className="whitespace-nowrap p-2 text-right">S/ {line.total}</td></tr>)}
          </tbody></table></div>
        </section>
        <div className="mt-5 grid items-end gap-4 sm:grid-cols-[minmax(200px,1fr)_minmax(270px,310px)]"><p className="m-0 text-xs font-semibold uppercase">{amountInWords(sale.total)}</p><dl className="ml-auto grid w-full max-w-sm gap-1 text-xs">
          <div className="flex justify-between gap-3 py-1"><dt>Sub total ventas</dt><dd className="m-0">S/ {(Number(sale.subtotal) + Number(sale.descuento)).toFixed(2)}</dd></div>
          <div className="flex justify-between gap-3 py-1"><dt>Descuentos ({sale.descuentoPorcentaje}%)</dt><dd className="m-0">S/ {sale.descuento}</dd></div>
          <div className="flex justify-between gap-3 py-1"><dt>Valor de venta</dt><dd className="m-0">S/ {sale.subtotal}</dd></div>
          <div className="flex justify-between gap-3 py-1"><dt>IGV ({sale.tasaImpuesto}%)</dt><dd className="m-0">S/ {sale.impuesto}</dd></div>
          <div className="flex justify-between gap-3 border-t border-stone-900 pt-2 text-sm font-bold"><dt>Importe total</dt><dd className="m-0">S/ {sale.total}</dd></div>
        </dl></div>
          {Number(sale.anticipoAplicado) > 0 && <dl className="ml-auto mt-4 grid w-full max-w-sm gap-2 border-t border-stone-200 pt-3 text-xs"><div className="flex justify-between gap-3"><dt>Adelanto previamente pagado ({sale.pedidoCodigo}-ANT)</dt><dd className="m-0">S/ {sale.anticipoAplicado}</dd></div><div className="flex justify-between gap-3"><dt>Saldo cancelado al entregar</dt><dd className="m-0">S/ {sale.saldoCobrado}</dd></div></dl>}
        <footer className="mt-7 border-t border-stone-200 pt-3 text-center text-xs">Gracias por su compra.</footer>
      </article>
    </ModulePage>
  );
}
