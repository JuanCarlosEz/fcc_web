import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ModulePage } from "@/components/module-page";
import { ReportExportActions } from "@/components/report-export-actions";
import { displayDate, getCajaRange, limaToday, localDayStart, money, type CajaPeriod } from "@/lib/caja-period";
import { prisma } from "@/lib/prisma";

export const instant = false;

const one = (value: string | string[] | undefined, fallback: string) => typeof value === "string" ? value : fallback;
const periodNames: Record<CajaPeriod, string> = { dia: "diario", semana: "semanal", mes: "mensual", rango: "por rango" };
const receiptNames: Record<string, string> = { NOTA_VENTA: "Nota de venta", BOLETA: "Boleta", FACTURA: "Factura" };
type PageSearch = Promise<Record<string, string | string[] | undefined>>;

export default async function ReportesPage({ searchParams }: { searchParams: PageSearch }) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== "ADMINISTRADOR") redirect("/inicio");
  const isAdmin = true;
  const query = await searchParams;
  const requestedPeriod = one(query.periodo, "mes") as CajaPeriod;
  const period: CajaPeriod = ["dia", "semana", "mes", "rango"].includes(requestedPeriod) ? requestedPeriod : "mes";
  const today = limaToday();
  const dia = one(query.dia, today);
  const desde = one(query.desde, `${today.slice(0, 7)}-01`);
  const hasta = one(query.hasta, today);
  const range = getCajaRange(period, dia, desde, hasta);
  const start = localDayStart(range.start);
  const end = localDayStart(range.end);

  const [sales, orders, cashSales, expenses] = await Promise.all([
    prisma.venta.findMany({ where: { creadoEn: { gte: start, lt: end } }, include: { cliente: { select: { nombreRazonSocial: true } }, detalles: { select: { nombreProducto: true, colorNombre: true, cantidad: true } } }, orderBy: { creadoEn: "desc" } }),
    isAdmin ? prisma.pedido.findMany({ where: { creadoEn: { gte: start, lt: end } }, select: { codigo: true, tipoMueble: true, creadoEn: true, anticipo: true, cliente: { select: { nombreRazonSocial: true } } } }) : Promise.resolve([]),
    isAdmin ? prisma.venta.findMany({ where: { creadoEn: { gte: start, lt: end } }, select: { codigo: true, pedidoId: true, tipoComprobante: true, creadoEn: true, total: true, saldoCobrado: true, cliente: { select: { nombreRazonSocial: true } } }, orderBy: { creadoEn: "desc" } }) : Promise.resolve([]),
    isAdmin ? prisma.egresoCaja.findMany({ where: { fecha: { gte: start, lt: end } }, select: { proveedor: true, concepto: true, importe: true, fecha: true }, orderBy: [{ fecha: "desc" }, { creadoEn: "desc" }] }) : Promise.resolve([]),
  ]);

  const salesRows = sales.map((sale) => ({
    fecha: displayDate(sale.creadoEn),
    codigo: sale.codigo,
    cliente: sale.cliente.nombreRazonSocial,
    comprobante: receiptNames[sale.tipoComprobante] ?? sale.tipoComprobante,
    detalle: sale.detalles.map((line) => `${line.nombreProducto}${line.colorNombre ? ` (${line.colorNombre})` : ""} × ${line.cantidad}`).join(", "),
    cantidad: sale.detalles.reduce((sum, line) => sum + line.cantidad, 0),
    total: sale.total.toFixed(2),
  }));
  const cashRows = isAdmin ? [
    ...orders.map((order) => ({ date: order.creadoEn, tipo: "Adelanto de pedido", referencia: `${order.codigo}-ANT`, detalle: `${order.cliente.nombreRazonSocial} · ${order.tipoMueble}`, ingreso: Number(order.anticipo), egreso: 0 })),
    ...cashSales.flatMap((sale) => {
      const amount = sale.pedidoId ? Number(sale.saldoCobrado) : Number(sale.total);
      if (amount <= 0) return [];
      return [{ date: sale.creadoEn, tipo: sale.pedidoId ? "Saldo de pedido" : "Venta confirmada", referencia: sale.codigo, detalle: `${sale.cliente.nombreRazonSocial} · ${sale.pedidoId ? "saldo al entregar" : (receiptNames[sale.tipoComprobante] ?? sale.tipoComprobante)}`, ingreso: amount, egreso: 0 }];
    }),
    ...expenses.map((expense) => ({ date: new Date(`${expense.fecha.toISOString().slice(0, 10)}T12:00:00Z`), tipo: "Egreso", referencia: expense.proveedor, detalle: expense.concepto, ingreso: 0, egreso: Number(expense.importe) })),
  ].sort((a, b) => b.date.getTime() - a.date.getTime()) : [];

  const salesTotal = sales.reduce((sum, sale) => sum + Number(sale.total), 0);
  const soldUnits = sales.reduce((sum, sale) => sum + sale.detalles.reduce((lineSum, line) => lineSum + line.cantidad, 0), 0);
  const averageTicket = sales.length ? salesTotal / sales.length : 0;
  const incomeTotal = cashRows.reduce((sum, row) => sum + row.ingreso, 0);
  const expenseTotal = cashRows.reduce((sum, row) => sum + row.egreso, 0);
  const periodKey = `${range.start}-${range.endInclusive}`;
  const exportSales = salesRows.map((row) => ({ ...row, total: row.total }));
  const exportCash = cashRows.map((row) => ({ fecha: displayDate(row.date), tipo: row.tipo, referencia: row.referencia, detalle: row.detalle, ingreso: row.ingreso.toFixed(2), egreso: row.egreso.toFixed(2) }));

  return (
    <ModulePage title="Reportes" activeHref="/reportes" subtitle="Consulta, imprime y descarga reportes de ventas y de caja según el período seleccionado.">
      <div className="grid min-w-0 gap-4">
        <form className="grid grid-cols-1 items-end gap-3 rounded-xl border border-stone-200 bg-ivory p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-5" method="get" action="/reportes">
          <label className="grid min-w-0 gap-1.5 text-xs font-semibold text-stone-600">Período<select className="h-10 min-w-0 rounded-lg border border-stone-300 bg-white px-3 text-sm font-normal text-ink outline-none focus:border-sage focus:ring-2 focus:ring-sage/20" name="periodo" defaultValue={period}><option value="dia">Diario</option><option value="semana">Semanal</option><option value="mes">Mensual</option><option value="rango">Rango de fechas</option></select></label>
          <label className="grid gap-1.5 text-xs font-semibold text-stone-600">Fecha de referencia<input className="h-10 rounded-lg border border-stone-300 bg-white px-3 text-sm font-normal text-ink outline-none focus:border-sage focus:ring-2 focus:ring-sage/20" type="date" name="dia" defaultValue={dia} /></label>
          <label className="grid gap-1.5 text-xs font-semibold text-stone-600">Desde<input className="h-10 rounded-lg border border-stone-300 bg-white px-3 text-sm font-normal text-ink outline-none focus:border-sage focus:ring-2 focus:ring-sage/20" type="date" name="desde" defaultValue={desde} /></label>
          <label className="grid gap-1.5 text-xs font-semibold text-stone-600">Hasta<input className="h-10 rounded-lg border border-stone-300 bg-white px-3 text-sm font-normal text-ink outline-none focus:border-sage focus:ring-2 focus:ring-sage/20" type="date" name="hasta" defaultValue={hasta} /></label>
          <button className="min-h-10 rounded-lg bg-sage px-4 text-sm font-semibold text-white transition hover:bg-walnut" type="submit">Generar reporte</button>
        </form>
        <div className="text-xs text-muted">Período: <strong className="font-semibold text-ink">{displayDate(start)}{range.endInclusive !== range.start ? ` – ${displayDate(localDayStart(range.endInclusive))}` : ""}</strong></div>
        <section className="overflow-hidden rounded-xl border border-stone-200 bg-ivory shadow-sm">
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 px-5 py-4"><div><h2 className="m-0 text-base font-semibold text-ink">Reporte de ventas {periodNames[period]}</h2><p className="mb-0 mt-1 text-sm text-muted">Operaciones, productos, cantidades e importes confirmados.</p></div><strong className="whitespace-nowrap text-sm font-semibold text-sage">Total vendido: {money(salesTotal)}</strong></header>
          <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-3"><article className="grid gap-1 rounded-lg border border-stone-200 bg-white p-3"><span className="text-[10px] font-bold uppercase tracking-wider text-muted">Operaciones</span><strong className="text-xl font-semibold text-sage">{sales.length}</strong></article><article className="grid gap-1 rounded-lg border border-stone-200 bg-white p-3"><span className="text-[10px] font-bold uppercase tracking-wider text-muted">Unidades vendidas</span><strong className="text-xl font-semibold text-sage">{soldUnits}</strong></article><article className="grid gap-1 rounded-lg border border-stone-200 bg-white p-3"><span className="text-[10px] font-bold uppercase tracking-wider text-muted">Ticket promedio</span><strong className="text-xl font-semibold text-sage">{money(averageTicket)}</strong></article></div>
          <div className="overflow-x-auto"><table className="w-full min-w-[900px] border-collapse text-left text-sm"><thead><tr className="border-y border-stone-200 bg-stone-50 text-[10px] uppercase tracking-wider text-muted"><th className="px-4 py-3">Fecha</th><th className="px-4 py-3">Comprobante</th><th className="px-4 py-3">Cliente</th><th className="px-4 py-3">Productos / muebles</th><th className="px-4 py-3">Unidades</th><th className="px-4 py-3">Total</th></tr></thead><tbody>{salesRows.length ? salesRows.map((sale, index) => <tr className="border-b border-stone-100 align-top last:border-0" key={`${sale.codigo}-${index}`}><td className="whitespace-nowrap px-4 py-3" data-label="Fecha">{sale.fecha}</td><td className="px-4 py-3" data-label="Comprobante"><Link className="font-semibold text-sage hover:underline" href={`/ventas/${sales[index].id}`}>{sale.codigo}</Link><small className="mt-1 block text-xs text-muted">{sale.comprobante}</small></td><td className="px-4 py-3" data-label="Cliente">{sale.cliente}</td><td className="max-w-sm px-4 py-3 text-xs" data-label="Productos / muebles">{sale.detalle}</td><td className="px-4 py-3" data-label="Unidades">{sale.cantidad}</td><td className="whitespace-nowrap px-4 py-3 font-semibold" data-label="Total">S/ {sale.total}</td></tr>) : <tr><td className="p-6 text-center text-sm text-muted" colSpan={6}>No hay ventas dentro del período seleccionado.</td></tr>}</tbody></table></div>
        </section>

        {isAdmin && <section className="overflow-hidden rounded-xl border border-stone-200 bg-ivory shadow-sm"><header className="border-b border-stone-200 px-5 py-4"><h2 className="m-0 text-base font-semibold text-ink">Reporte de ingresos y egresos {periodNames[period]}</h2><p className="mb-0 mt-1 text-sm text-muted">Incluye ventas de tienda, adelantos, saldos de pedidos y pagos a proveedores.</p></header>
          <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-3"><article className="grid gap-1 rounded-lg border border-stone-200 bg-white p-3"><span className="text-[10px] font-bold uppercase tracking-wider text-muted">Ingresos</span><strong className="text-xl font-semibold text-emerald-700">{money(incomeTotal)}</strong></article><article className="grid gap-1 rounded-lg border border-stone-200 bg-white p-3"><span className="text-[10px] font-bold uppercase tracking-wider text-muted">Egresos</span><strong className="text-xl font-semibold text-red-700">{money(expenseTotal)}</strong></article><article className="grid gap-1 rounded-lg border border-stone-200 bg-white p-3"><span className="text-[10px] font-bold uppercase tracking-wider text-muted">Saldo neto</span><strong className={`text-xl font-semibold ${incomeTotal - expenseTotal < 0 ? "text-red-700" : "text-sage"}`}>{money(incomeTotal - expenseTotal)}</strong></article></div>
          <div className="overflow-x-auto"><table className="w-full min-w-[850px] border-collapse text-left text-sm"><thead><tr className="border-y border-stone-200 bg-stone-50 text-[10px] uppercase tracking-wider text-muted"><th className="px-4 py-3">Fecha</th><th className="px-4 py-3">Movimiento</th><th className="px-4 py-3">Referencia</th><th className="px-4 py-3">Detalle</th><th className="px-4 py-3">Ingreso</th><th className="px-4 py-3">Egreso</th></tr></thead><tbody>{cashRows.length ? cashRows.map((row, index) => <tr className="border-b border-stone-100 last:border-0" key={`${row.tipo}-${row.referencia}-${index}`}><td className="px-4 py-3" data-label="Fecha">{displayDate(row.date)}</td><td className="px-4 py-3" data-label="Movimiento">{row.tipo}</td><td className="px-4 py-3 font-mono text-xs" data-label="Referencia">{row.referencia}</td><td className="px-4 py-3" data-label="Detalle">{row.detalle}</td><td className="whitespace-nowrap px-4 py-3 font-semibold text-emerald-700" data-label="Ingreso">{row.ingreso ? money(row.ingreso) : "—"}</td><td className="whitespace-nowrap px-4 py-3 font-semibold text-red-700" data-label="Egreso">{row.egreso ? money(row.egreso) : "—"}</td></tr>) : <tr><td className="p-6 text-center text-sm text-muted" colSpan={6}>No hay movimientos de caja dentro del período seleccionado.</td></tr>}</tbody><tfoot><tr className="border-t border-stone-200 bg-stone-50 font-semibold"><th className="px-4 py-3 text-left" colSpan={4}>Totales</th><th className="px-4 py-3 text-emerald-700">{money(incomeTotal)}</th><th className="px-4 py-3 text-red-700">{money(expenseTotal)}</th></tr></tfoot></table></div>
        </section>}
        <ReportExportActions sales={exportSales} cash={isAdmin ? exportCash : undefined} period={periodKey} />
        {!isAdmin && <p className="m-0 rounded-lg bg-stone-100 p-3 text-sm text-muted">Los reportes de caja están disponibles solo para ADMINISTRADOR. Puedes imprimir o descargar el reporte de ventas.</p>}
      </div>
    </ModulePage>
  );
}
