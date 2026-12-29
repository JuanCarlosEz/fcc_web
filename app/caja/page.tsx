import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ModulePage } from "@/components/module-page";
import { displayDate, getCajaRange, limaToday, localDayStart, money, type CajaPeriod } from "@/lib/caja-period";
import { prisma } from "@/lib/prisma";
import { WalletCards, ArrowDownLeft, ArrowUpRight, Scale, CalendarDays } from "lucide-react";

export const instant = false;

type Search = Promise<Record<string, string | string[] | undefined>>;
type Movement = { date: Date; kind: string; reference: string; detail: string; income: number; expense: number };
const one = (value: string | string[] | undefined, fallback = "") => typeof value === "string" ? value : fallback;

export default async function CajaPage({ searchParams }: { searchParams: Search }) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== "ADMINISTRADOR") redirect("/inicio");
  const query = await searchParams;
  const requestedPeriod = one(query.periodo, "dia") as CajaPeriod;
  const period: CajaPeriod = ["dia", "semana", "mes", "rango"].includes(requestedPeriod) ? requestedPeriod : "dia";
  const cashPeriod = period;
  const today = limaToday();
  const dia = one(query.dia, today);
  const desde = one(query.desde, dia);
  const hasta = one(query.hasta, dia);
  const range = getCajaRange(cashPeriod, dia, desde, hasta);
  const start = localDayStart(range.start);
  const end = localDayStart(range.end);
  const [orders, cashSales, expenses] = await Promise.all([
    prisma.pedido.findMany({
      where: { creadoEn: { gte: start, lt: end } },
      select: { id: true, codigo: true, tipoMueble: true, creadoEn: true, anticipo: true, cliente: { select: { nombreRazonSocial: true } } },
    }),
    prisma.venta.findMany({
      where: { creadoEn: { gte: start, lt: end } },
      select: { codigo: true, pedidoId: true, tipoComprobante: true, creadoEn: true, total: true, saldoCobrado: true, cliente: { select: { nombreRazonSocial: true } } },
      orderBy: { creadoEn: "desc" },
    }),
    prisma.egresoCaja.findMany({
      where: { fecha: { gte: start, lt: end } },
      select: { proveedor: true, concepto: true, importe: true, fecha: true, creadoEn: true },
      orderBy: [{ fecha: "desc" }, { creadoEn: "desc" }],
    }),
  ]);

  const movements: Movement[] = [
    ...orders.map((order) => ({ date: order.creadoEn, kind: "Adelanto de pedido", reference: `${order.codigo}-ANT`, detail: `${order.cliente.nombreRazonSocial} · ${order.tipoMueble}`, income: Number(order.anticipo), expense: 0 })),
    ...cashSales.flatMap((sale) => {
      const amount = sale.pedidoId ? Number(sale.saldoCobrado) : Number(sale.total);
      if (amount <= 0) return [];
      const description = sale.pedidoId
        ? `${sale.cliente.nombreRazonSocial} · saldo cancelado al entregar`
        : `${sale.cliente.nombreRazonSocial} · ${sale.tipoComprobante.replaceAll("_", " ")}`;
      return [{ date: sale.creadoEn, kind: sale.pedidoId ? "Saldo de pedido" : "Venta confirmada", reference: sale.codigo, detail: description, income: amount, expense: 0 }];
    }),
    ...expenses.map((expense) => ({ date: new Date(`${expense.fecha.toISOString().slice(0, 10)}T12:00:00Z`), kind: "Egreso", reference: expense.proveedor, detail: expense.concepto, income: 0, expense: Number(expense.importe) })),
  ].sort((a, b) => b.date.getTime() - a.date.getTime());

  const incomeTotal = movements.reduce((sum, item) => sum + item.income, 0);
  const expenseTotal = movements.reduce((sum, item) => sum + item.expense, 0);
  const balance = incomeTotal - expenseTotal;
  const periodLabels: Record<CajaPeriod, string> = { dia: "diario", semana: "semanal", mes: "mensual", rango: "del período" };

  return (
    <ModulePage title="Caja" activeHref="/caja" hidePageHeading>
      <div className="grid min-w-0 gap-5">
        <header className="flex items-start gap-3"><span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-sage/10 text-sage"><WalletCards className="size-5" aria-hidden="true" /></span><div><p className="m-0 text-[11px] font-bold uppercase tracking-[.16em] text-muted">Administración financiera</p><h1 className="mb-1 mt-1 text-2xl font-semibold tracking-tight text-ink">Caja</h1><p className="m-0 text-sm text-muted">Consulta ingresos, egresos y saldo del período.</p></div></header>
        <section className="grid gap-4 rounded-[14px] border border-line bg-ivory p-4 shadow-[0_1px_2px_rgba(43,31,22,.04),0_6px_20px_rgba(43,31,22,.05)] sm:p-5">
          <header className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="m-0 text-base font-semibold text-ink">Resumen {periodLabels[cashPeriod]} de caja</h2><p className="mb-0 mt-1 inline-flex items-center gap-1.5 text-sm text-muted"><CalendarDays className="size-4" aria-hidden="true" />{displayDate(start)}{range.endInclusive !== range.start ? ` – ${displayDate(localDayStart(range.endInclusive))}` : ""}</p></div></header>
          <form className="grid grid-cols-1 items-end gap-3 rounded-xl border border-line bg-white p-3 sm:grid-cols-2 sm:p-4 lg:grid-cols-5" method="get" action="/caja">
            <label className="grid min-w-0 gap-1.5 text-xs font-semibold text-ink">Período de caja<select className="h-10 min-w-0 rounded-lg border border-line bg-[#fbfcfb] px-3 text-sm font-normal text-ink outline-none transition focus:border-sage focus:bg-white focus:ring-2 focus:ring-sage/15" name="periodo" defaultValue={period}><option value="dia">Diario</option><option value="semana">Semanal</option><option value="mes">Mensual</option><option value="rango">Rango de fechas</option></select></label>
            <label className="grid gap-1.5 text-xs font-semibold text-ink">Fecha de referencia<input className="h-10 rounded-lg border border-line bg-[#fbfcfb] px-3 text-sm font-normal text-ink outline-none transition focus:border-sage focus:bg-white focus:ring-2 focus:ring-sage/15" type="date" name="dia" defaultValue={dia} /></label>
            <label className="grid gap-1.5 text-xs font-semibold text-ink">Desde<input className="h-10 rounded-lg border border-line bg-[#fbfcfb] px-3 text-sm font-normal text-ink outline-none transition focus:border-sage focus:bg-white focus:ring-2 focus:ring-sage/15" type="date" name="desde" defaultValue={desde} /></label>
            <label className="grid gap-1.5 text-xs font-semibold text-ink">Hasta<input className="h-10 rounded-lg border border-line bg-[#fbfcfb] px-3 text-sm font-normal text-ink outline-none transition focus:border-sage focus:bg-white focus:ring-2 focus:ring-sage/15" type="date" name="hasta" defaultValue={hasta} /></label>
            <button className="min-h-10 rounded-lg bg-sage px-4 text-sm font-semibold text-white transition hover:bg-walnut focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2" type="submit">Consultar</button>
          </form>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <article className="flex items-center gap-3 rounded-xl border border-line bg-white p-4"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700"><ArrowDownLeft className="size-5" aria-hidden="true" /></span><div className="grid gap-0.5"><span className="text-[10px] font-bold uppercase tracking-wider text-muted">Ingresos</span><strong className="text-xl font-semibold text-ink">{money(incomeTotal)}</strong><small className="text-xs text-muted">Ventas, adelantos y saldos</small></div></article>
            <article className="flex items-center gap-3 rounded-xl border border-line bg-white p-4"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-rose-50 text-rose-700"><ArrowUpRight className="size-5" aria-hidden="true" /></span><div className="grid gap-0.5"><span className="text-[10px] font-bold uppercase tracking-wider text-muted">Egresos</span><strong className="text-xl font-semibold text-ink">{money(expenseTotal)}</strong><small className="text-xs text-muted">Pagos a proveedores</small></div></article>
            <article className="flex items-center gap-3 rounded-xl border border-line bg-white p-4"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-sage/10 text-sage"><Scale className="size-5" aria-hidden="true" /></span><div className="grid gap-0.5"><span className="text-[10px] font-bold uppercase tracking-wider text-muted">Saldo del período</span><strong className={`text-xl font-semibold ${balance < 0 ? "text-rose-700" : "text-ink"}`}>{money(balance)}</strong><small className="text-xs text-muted">Ingresos menos egresos</small></div></article>
          </div>
          <div className="overflow-x-auto rounded-xl border border-line bg-white"><table className="w-full min-w-[760px] border-collapse text-left text-sm"><thead><tr className="border-b border-line bg-[#f8f9f7] text-[10px] uppercase tracking-[.12em] text-muted"><th className="px-4 py-3">Fecha</th><th className="px-4 py-3">Movimiento</th><th className="px-4 py-3">Referencia</th><th className="px-4 py-3">Detalle</th><th className="px-4 py-3">Ingreso</th><th className="px-4 py-3">Egreso</th></tr></thead><tbody>
            {movements.length === 0 ? <tr><td className="p-8 text-center text-sm text-muted" colSpan={6}>No hay movimientos en este período.</td></tr> : movements.map((item, index) => <tr className="border-b border-line/70 last:border-0 hover:bg-sage/[.035]" key={`${item.kind}-${item.reference}-${index}`}><td className="px-4 py-3 text-xs" data-label="Fecha">{displayDate(item.date)}</td><td className="px-4 py-3" data-label="Movimiento"><span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${item.expense ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"}`}>{item.kind}</span></td><td className="px-4 py-3 font-mono text-xs" data-label="Referencia">{item.reference}</td><td className="px-4 py-3" data-label="Detalle">{item.detail}</td><td className="whitespace-nowrap px-4 py-3 font-semibold text-emerald-700" data-label="Ingreso">{item.income ? money(item.income) : "—"}</td><td className="whitespace-nowrap px-4 py-3 font-semibold text-rose-700" data-label="Egreso">{item.expense ? money(item.expense) : "—"}</td></tr>)}
          </tbody><tfoot><tr className="border-t border-line bg-[#f8f9f7] font-semibold"><th className="px-4 py-3 text-left" colSpan={4}>Totales</th><th className="px-4 py-3 text-emerald-700">{money(incomeTotal)}</th><th className="px-4 py-3 text-rose-700">{money(expenseTotal)}</th></tr></tfoot></table></div>
        </section>
      </div>
    </ModulePage>
  );
}
