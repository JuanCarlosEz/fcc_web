import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ModulePage } from "@/components/module-page";
import { ReportFilterForm } from "@/components/report-filter-form";
import { ReportExportActions } from "@/components/report-export-actions";
import { ReportSections, type ReportHistoryItem } from "@/components/report-sections";
import { displayDate, limaToday, localDayStart, money } from "@/lib/caja-period";
import { getReportRange, type ReportPeriod } from "@/lib/report-period";
import { prisma } from "@/lib/prisma";

export const instant = false;

const one = (value: string | string[] | undefined, fallback: string) => typeof value === "string" ? value : fallback;
const periodNames: Record<ReportPeriod, string> = { hoy: "de hoy", "7dias": "de los últimos 7 días", "30dias": "de los últimos 30 días", manual: "por rango manual" };
const receiptNames: Record<string, string> = { NOTA_VENTA: "Nota de venta", BOLETA: "Boleta", FACTURA: "Factura" };
const quoteTypeNames: Record<string, string> = { TIENDA: "Mueble en tienda", PEDIDO: "Pedido a medida" };
const quoteStatusNames: Record<string, string> = { ELABORADA: "Elaborada", ACEPTADA: "Aceptada", CONVERTIDA: "Convertida", RECHAZADA: "Rechazada" };
const orderStatusNames: Record<string, string> = { PENDIENTE: "Pendiente", EN_ELABORACION: "En elaboración", LISTO_PARA_ENTREGA: "Listo para entrega", ENTREGADO: "Entregado" };
const subjectNames = { ventas: "Ventas", cotizaciones: "Cotizaciones", pedidos: "Pedidos", caja: "Ingresos y egresos" } as const;
type ReportSubject = keyof typeof subjectNames;
type PageSearch = Promise<Record<string, string | string[] | undefined>>;

function formatMoney(value: { toString(): string }) {
  return money(Number(value));
}

export default async function ReportesPage({ searchParams }: { searchParams: PageSearch }) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== "ADMINISTRADOR") redirect("/inicio");

  const query = await searchParams;
  const requestedPeriod = one(query.periodo, "hoy") as ReportPeriod;
  const period: ReportPeriod = ["hoy", "7dias", "30dias", "manual"].includes(requestedPeriod) ? requestedPeriod : "hoy";
  const requestedSubject = one(query.asunto, "ventas") as ReportSubject;
  const subject: ReportSubject = Object.hasOwn(subjectNames, requestedSubject) ? requestedSubject : "ventas";
  const hasGeneratedReport = one(query.generado, "") === "1";
  const today = limaToday();
  const requestedDesde = one(query.desde, today);
  const requestedHasta = one(query.hasta, today);
  const range = getReportRange(period, requestedDesde, requestedHasta);
  const desde = range.start;
  const hasta = range.endInclusive;
  const start = localDayStart(range.start);
  const end = localDayStart(range.end);
  const dateWhere = { gte: start, lt: end };
  const rawGeneratedAt = one(query.generadoEn, "");
  const generatedAtMillis = /^\d{13}$/.test(rawGeneratedAt) ? Number(rawGeneratedAt) : 0;
  const generatedAt = generatedAtMillis ? new Date(generatedAtMillis).toISOString() : "";
  const historyParams = new URLSearchParams({ asunto: subject, periodo: period, desde, hasta, generado: "1" });
  if (rawGeneratedAt) historyParams.set("generadoEn", rawGeneratedAt);
  const historyReport: ReportHistoryItem | null = hasGeneratedReport ? {
    key: rawGeneratedAt || `${subject}-${period}-${range.start}-${range.endInclusive}`,
    href: `/reportes?${historyParams.toString()}`,
    subject: subjectNames[subject],
    period: `${periodNames[period]}`,
    dateRange: `${displayDate(start)}${range.endInclusive !== range.start ? ` – ${displayDate(localDayStart(range.endInclusive))}` : ""}`,
    generatedAt,
  } : null;

  const [sales, quotes, orders, expenses] = await Promise.all([
    hasGeneratedReport && (subject === "ventas" || subject === "caja")
      ? prisma.venta.findMany({ where: { creadoEn: dateWhere }, include: { cliente: { select: { nombreRazonSocial: true } }, detalles: { select: { nombreProducto: true, colorNombre: true, cantidad: true } } }, orderBy: { creadoEn: "desc" } })
      : Promise.resolve([]),
    hasGeneratedReport && subject === "cotizaciones"
      ? prisma.cotizacion.findMany({ where: { creadoEn: dateWhere }, include: { cliente: { select: { nombreRazonSocial: true } }, detalles: { select: { nombreProducto: true, colorNombre: true, cantidad: true } } }, orderBy: { creadoEn: "desc" } })
      : Promise.resolve([]),
    hasGeneratedReport && (subject === "pedidos" || subject === "caja")
      ? prisma.pedido.findMany({ where: { creadoEn: dateWhere }, select: { id: true, codigo: true, tipoMueble: true, creadoEn: true, fechaEntrega: true, estado: true, precioAcordado: true, anticipo: true, saldoPendiente: true, cliente: { select: { nombreRazonSocial: true } }, muebles: { select: { nombre: true } } }, orderBy: { creadoEn: "desc" } })
      : Promise.resolve([]),
    hasGeneratedReport && subject === "caja"
      ? prisma.egresoCaja.findMany({ where: { fecha: dateWhere }, select: { proveedor: true, concepto: true, importe: true, fecha: true }, orderBy: [{ fecha: "desc" }, { creadoEn: "desc" }] })
      : Promise.resolve([]),
  ]);

  const salesTotal = sales.reduce((sum, sale) => sum + Number(sale.total), 0);
  const soldUnits = sales.reduce((sum, sale) => sum + sale.detalles.reduce((lineSum, line) => lineSum + line.cantidad, 0), 0);
  const averageTicket = sales.length ? salesTotal / sales.length : 0;
  const quoteTotal = quotes.reduce((sum, quote) => sum + Number(quote.total), 0);
  const orderTotal = orders.reduce((sum, order) => sum + Number(order.precioAcordado), 0);

  const cashRows = [
    ...orders.map((order) => ({ date: order.creadoEn, tipo: "Adelanto de pedido", referencia: `${order.codigo}-ANT`, detalle: `${order.cliente.nombreRazonSocial} · ${order.tipoMueble}`, ingreso: Number(order.anticipo), egreso: 0 })),
    ...sales.flatMap((sale) => {
      const amount = sale.pedidoId ? Number(sale.saldoCobrado) : Number(sale.total);
      if (amount <= 0) return [];
      return [{ date: sale.creadoEn, tipo: sale.pedidoId ? "Saldo de pedido" : "Venta confirmada", referencia: sale.codigo, detalle: `${sale.cliente.nombreRazonSocial} · ${sale.pedidoId ? "saldo al entregar" : (receiptNames[sale.tipoComprobante] ?? sale.tipoComprobante)}`, ingreso: amount, egreso: 0 }];
    }),
    ...expenses.map((expense) => ({ date: new Date(`${expense.fecha.toISOString().slice(0, 10)}T12:00:00Z`), tipo: "Egreso", referencia: expense.proveedor, detalle: expense.concepto, ingreso: 0, egreso: Number(expense.importe) })),
  ].sort((a, b) => b.date.getTime() - a.date.getTime());
  const incomeTotal = cashRows.reduce((sum, row) => sum + row.ingreso, 0);
  const expenseTotal = cashRows.reduce((sum, row) => sum + row.egreso, 0);
  const periodKey = `${range.start}-${range.endInclusive}`;

  let csvRows: (string | number)[][];
  if (subject === "ventas") {
    csvRows = [["Fecha", "Código", "Cliente", "Comprobante", "Detalle", "Unidades", "Total"], ...sales.map((sale) => [displayDate(sale.creadoEn), sale.codigo, sale.cliente.nombreRazonSocial, receiptNames[sale.tipoComprobante] ?? sale.tipoComprobante, sale.detalles.map((line) => `${line.nombreProducto}${line.colorNombre ? ` (${line.colorNombre})` : ""} × ${line.cantidad}`).join(", "), sale.detalles.reduce((sum, line) => sum + line.cantidad, 0), sale.total.toString()])];
  } else if (subject === "cotizaciones") {
    csvRows = [["Fecha", "Código", "Cliente", "Tipo", "Estado", "Detalle", "Total cotizado"], ...quotes.map((quote) => [displayDate(quote.creadoEn), quote.codigo, quote.cliente.nombreRazonSocial, quoteTypeNames[quote.tipo] ?? quote.tipo, quoteStatusNames[quote.estado] ?? quote.estado, quote.detalles.map((line) => `${line.nombreProducto}${line.colorNombre ? ` (${line.colorNombre})` : ""} × ${line.cantidad}`).join(", "), quote.total.toString()])];
  } else if (subject === "pedidos") {
    csvRows = [["Fecha de registro", "Código", "Cliente", "Muebles", "Estado", "Entrega", "Total acordado", "Adelanto", "Saldo pendiente"], ...orders.map((order) => [displayDate(order.creadoEn), order.codigo, order.cliente.nombreRazonSocial, order.muebles.map((item) => item.nombre).join(", ") || order.tipoMueble, orderStatusNames[order.estado] ?? order.estado, displayDate(order.fechaEntrega), order.precioAcordado.toString(), order.anticipo.toString(), order.saldoPendiente.toString()])];
  } else {
    csvRows = [["Fecha", "Movimiento", "Referencia", "Detalle", "Ingreso", "Egreso"], ...cashRows.map((row) => [displayDate(row.date), row.tipo, row.referencia, row.detalle, row.ingreso.toFixed(2), row.egreso.toFixed(2)])];
  }

  return (
    <ModulePage title="Reportes" activeHref="/reportes" subtitle="Elige el período y el asunto para consultar, imprimir o guardar el reporte.">
      <div className="grid min-w-0 gap-4">
        <ReportFilterForm key={`${subject}-${period}-${desde}-${hasta}`} subject={subject} period={period} desde={desde} hasta={hasta} />
        <ReportSections generated={hasGeneratedReport} currentReport={historyReport}>
        <section className="overflow-hidden rounded-xl border border-stone-200 bg-ivory shadow-sm print:overflow-visible print:rounded-none print:border-0 print:bg-white print:shadow-none" aria-labelledby="report-title">
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 px-5 py-4"><div><h2 id="report-title" className="m-0 text-base font-semibold text-ink">Reporte de {subjectNames[subject].toLowerCase()} {periodNames[period]}</h2><p className="mb-0 mt-1 text-sm text-muted">Período: <strong className="font-semibold text-ink">{displayDate(start)}{range.endInclusive !== range.start ? ` – ${displayDate(localDayStart(range.endInclusive))}` : ""}</strong></p></div><ReportExportActions filename={`reporte-${subject}-${periodKey}.csv`} rows={csvRows} /> </header>

          {subject === "ventas" && <>
            <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-3"><article className="grid gap-1 rounded-lg border border-stone-200 bg-white p-3"><span className="text-[10px] font-bold uppercase tracking-wider text-muted">Ventas registradas</span><strong className="text-xl font-semibold text-sage">{sales.length}</strong></article><article className="grid gap-1 rounded-lg border border-stone-200 bg-white p-3"><span className="text-[10px] font-bold uppercase tracking-wider text-muted">Unidades vendidas</span><strong className="text-xl font-semibold text-sage">{soldUnits}</strong></article><article className="grid gap-1 rounded-lg border border-stone-200 bg-white p-3"><span className="text-[10px] font-bold uppercase tracking-wider text-muted">Total vendido · ticket promedio</span><strong className="text-xl font-semibold text-sage">{money(salesTotal)}</strong><small className="text-xs text-muted">{money(averageTicket)} por venta</small></article></div>
            <div className="overflow-x-auto print:overflow-visible"><table className="w-full min-w-[900px] border-collapse text-left text-sm print:min-w-0"><thead><tr className="border-y border-stone-200 bg-stone-50 text-[10px] uppercase tracking-wider text-muted"><th className="px-4 py-3">Fecha</th><th className="px-4 py-3">Comprobante</th><th className="px-4 py-3">Cliente</th><th className="px-4 py-3">Productos / muebles</th><th className="px-4 py-3">Unidades</th><th className="px-4 py-3">Total</th></tr></thead><tbody>{sales.length ? sales.map((sale) => <tr className="border-b border-stone-100 align-top last:border-0" key={sale.id}><td className="whitespace-nowrap px-4 py-3">{displayDate(sale.creadoEn)}</td><td className="px-4 py-3"><Link className="font-semibold text-sage hover:underline" href={`/ventas/${sale.id}`}>{sale.codigo}</Link><small className="mt-1 block text-xs text-muted">{receiptNames[sale.tipoComprobante] ?? sale.tipoComprobante}</small></td><td className="px-4 py-3">{sale.cliente.nombreRazonSocial}</td><td className="max-w-sm px-4 py-3 text-xs">{sale.detalles.map((line) => `${line.nombreProducto}${line.colorNombre ? ` (${line.colorNombre})` : ""} × ${line.cantidad}`).join(", ")}</td><td className="px-4 py-3">{sale.detalles.reduce((sum, line) => sum + line.cantidad, 0)}</td><td className="whitespace-nowrap px-4 py-3 font-semibold">{formatMoney(sale.total)}</td></tr>) : <tr><td className="p-6 text-center text-sm text-muted" colSpan={6}>No hay ventas dentro del período seleccionado.</td></tr>}</tbody></table></div>
          </>}

          {subject === "cotizaciones" && <>
            <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-3"><article className="grid gap-1 rounded-lg border border-stone-200 bg-white p-3"><span className="text-[10px] font-bold uppercase tracking-wider text-muted">Cotizaciones</span><strong className="text-xl font-semibold text-sage">{quotes.length}</strong></article><article className="grid gap-1 rounded-lg border border-stone-200 bg-white p-3"><span className="text-[10px] font-bold uppercase tracking-wider text-muted">Importe cotizado</span><strong className="text-xl font-semibold text-sage">{money(quoteTotal)}</strong></article><article className="grid gap-1 rounded-lg border border-stone-200 bg-white p-3"><span className="text-[10px] font-bold uppercase tracking-wider text-muted">Aceptadas</span><strong className="text-xl font-semibold text-sage">{quotes.filter((quote) => quote.estado === "ACEPTADA").length}</strong></article></div>
            <div className="overflow-x-auto print:overflow-visible"><table className="w-full min-w-[900px] border-collapse text-left text-sm print:min-w-0"><thead><tr className="border-y border-stone-200 bg-stone-50 text-[10px] uppercase tracking-wider text-muted"><th className="px-4 py-3">Fecha</th><th className="px-4 py-3">Código</th><th className="px-4 py-3">Cliente</th><th className="px-4 py-3">Asunto</th><th className="px-4 py-3">Detalle</th><th className="px-4 py-3">Estado</th><th className="px-4 py-3">Total</th></tr></thead><tbody>{quotes.length ? quotes.map((quote) => <tr className="border-b border-stone-100 align-top last:border-0" key={quote.id}><td className="whitespace-nowrap px-4 py-3">{displayDate(quote.creadoEn)}</td><td className="px-4 py-3 font-mono text-xs">{quote.codigo}</td><td className="px-4 py-3">{quote.cliente.nombreRazonSocial}</td><td className="px-4 py-3">{quoteTypeNames[quote.tipo] ?? quote.tipo}</td><td className="max-w-sm px-4 py-3 text-xs">{quote.detalles.map((line) => `${line.nombreProducto}${line.colorNombre ? ` (${line.colorNombre})` : ""} × ${line.cantidad}`).join(", ") || quote.especificaciones || "—"}</td><td className="px-4 py-3">{quoteStatusNames[quote.estado] ?? quote.estado}</td><td className="whitespace-nowrap px-4 py-3 font-semibold">{formatMoney(quote.total)}</td></tr>) : <tr><td className="p-6 text-center text-sm text-muted" colSpan={7}>No hay cotizaciones dentro del período seleccionado.</td></tr>}</tbody></table></div>
          </>}

          {subject === "pedidos" && <>
            <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-3"><article className="grid gap-1 rounded-lg border border-stone-200 bg-white p-3"><span className="text-[10px] font-bold uppercase tracking-wider text-muted">Pedidos registrados</span><strong className="text-xl font-semibold text-sage">{orders.length}</strong></article><article className="grid gap-1 rounded-lg border border-stone-200 bg-white p-3"><span className="text-[10px] font-bold uppercase tracking-wider text-muted">Importe acordado</span><strong className="text-xl font-semibold text-sage">{money(orderTotal)}</strong></article><article className="grid gap-1 rounded-lg border border-stone-200 bg-white p-3"><span className="text-[10px] font-bold uppercase tracking-wider text-muted">Pendientes de entrega</span><strong className="text-xl font-semibold text-sage">{orders.filter((order) => order.estado !== "ENTREGADO").length}</strong></article></div>
            <div className="overflow-x-auto print:overflow-visible"><table className="w-full min-w-[950px] border-collapse text-left text-sm print:min-w-0"><thead><tr className="border-y border-stone-200 bg-stone-50 text-[10px] uppercase tracking-wider text-muted"><th className="px-4 py-3">Registro</th><th className="px-4 py-3">Código</th><th className="px-4 py-3">Cliente</th><th className="px-4 py-3">Muebles</th><th className="px-4 py-3">Estado</th><th className="px-4 py-3">Entrega</th><th className="px-4 py-3">Total</th><th className="px-4 py-3">Adelanto</th><th className="px-4 py-3">Saldo</th></tr></thead><tbody>{orders.length ? orders.map((order) => <tr className="border-b border-stone-100 align-top last:border-0" key={order.id}><td className="whitespace-nowrap px-4 py-3">{displayDate(order.creadoEn)}</td><td className="px-4 py-3 font-mono text-xs">{order.codigo}</td><td className="px-4 py-3">{order.cliente.nombreRazonSocial}</td><td className="px-4 py-3">{order.muebles.map((item) => item.nombre).join(", ") || order.tipoMueble}</td><td className="px-4 py-3">{orderStatusNames[order.estado] ?? order.estado}</td><td className="whitespace-nowrap px-4 py-3">{displayDate(order.fechaEntrega)}</td><td className="whitespace-nowrap px-4 py-3 font-semibold">{formatMoney(order.precioAcordado)}</td><td className="whitespace-nowrap px-4 py-3">{formatMoney(order.anticipo)}</td><td className="whitespace-nowrap px-4 py-3">{formatMoney(order.saldoPendiente)}</td></tr>) : <tr><td className="p-6 text-center text-sm text-muted" colSpan={9}>No hay pedidos dentro del período seleccionado.</td></tr>}</tbody></table></div>
          </>}

          {subject === "caja" && <>
            <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-3"><article className="grid gap-1 rounded-lg border border-stone-200 bg-white p-3"><span className="text-[10px] font-bold uppercase tracking-wider text-muted">Ingresos</span><strong className="text-xl font-semibold text-emerald-700">{money(incomeTotal)}</strong></article><article className="grid gap-1 rounded-lg border border-stone-200 bg-white p-3"><span className="text-[10px] font-bold uppercase tracking-wider text-muted">Egresos</span><strong className="text-xl font-semibold text-red-700">{money(expenseTotal)}</strong></article><article className="grid gap-1 rounded-lg border border-stone-200 bg-white p-3"><span className="text-[10px] font-bold uppercase tracking-wider text-muted">Saldo neto</span><strong className={`text-xl font-semibold ${incomeTotal - expenseTotal < 0 ? "text-red-700" : "text-sage"}`}>{money(incomeTotal - expenseTotal)}</strong></article></div>
            <div className="overflow-x-auto print:overflow-visible"><table className="w-full min-w-[850px] border-collapse text-left text-sm print:min-w-0"><thead><tr className="border-y border-stone-200 bg-stone-50 text-[10px] uppercase tracking-wider text-muted"><th className="px-4 py-3">Fecha</th><th className="px-4 py-3">Movimiento</th><th className="px-4 py-3">Referencia</th><th className="px-4 py-3">Detalle</th><th className="px-4 py-3">Ingreso</th><th className="px-4 py-3">Egreso</th></tr></thead><tbody>{cashRows.length ? cashRows.map((row, index) => <tr className="border-b border-stone-100 last:border-0" key={`${row.tipo}-${row.referencia}-${index}`}><td className="whitespace-nowrap px-4 py-3">{displayDate(row.date)}</td><td className="px-4 py-3">{row.tipo}</td><td className="px-4 py-3 font-mono text-xs">{row.referencia}</td><td className="px-4 py-3">{row.detalle}</td><td className="whitespace-nowrap px-4 py-3 font-semibold text-emerald-700">{row.ingreso ? money(row.ingreso) : "—"}</td><td className="whitespace-nowrap px-4 py-3 font-semibold text-red-700">{row.egreso ? money(row.egreso) : "—"}</td></tr>) : <tr><td className="p-6 text-center text-sm text-muted" colSpan={6}>No hay movimientos de caja dentro del período seleccionado.</td></tr>}</tbody><tfoot><tr className="border-t border-stone-200 bg-stone-50 font-semibold"><th className="px-4 py-3 text-left" colSpan={4}>Totales</th><th className="px-4 py-3 text-emerald-700">{money(incomeTotal)}</th><th className="px-4 py-3 text-red-700">{money(expenseTotal)}</th></tr></tfoot></table></div>
          </>}
        </section>
        </ReportSections>
      </div>
    </ModulePage>
  );
}
