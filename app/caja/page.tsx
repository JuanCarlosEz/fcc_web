import Link from "next/link";
import { CajaFilters } from "@/components/caja-filters";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ModulePage } from "@/components/module-page";
import { displayDate, getCajaRange, limaToday, localDayStart, money, type CajaPeriod } from "@/lib/caja-period";
import { prisma } from "@/lib/prisma";
import { ArrowDownLeft, ArrowUpRight, Scale, CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";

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
  const buscar = one(query.buscar);
  const term = buscar.trim().toLocaleLowerCase("es");
  const filtered = movements.filter((item) => `${item.kind} ${item.reference} ${item.detail}`.toLocaleLowerCase("es").includes(term));
  const pages = Math.max(1, Math.ceil(filtered.length / 10));
  const page = Math.min(pages, Math.max(1, Math.floor(Number(one(query.pagina, "1"))) || 1));
  const visible = filtered.slice((page - 1) * 10, page * 10);
  const pageUrl = (target: number) => `/caja?${new URLSearchParams({ buscar, periodo: period, dia, desde, hasta, pagina: String(target) })}`;
  const th = "px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[.08em] text-muted";
  const pageButton = "grid size-8 place-items-center rounded-lg border border-[#d5dae0] bg-white text-ink no-underline hover:bg-[#f3f4f6]";

  return (
    <ModulePage
      title="Caja"
      activeHref="/caja"
      toolbar={<span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted"><CalendarDays className="size-4 text-sage" aria-hidden="true" />Resumen {periodLabels[cashPeriod]} · {displayDate(start)}{range.endInclusive !== range.start ? ` – ${displayDate(localDayStart(range.endInclusive))}` : ""}</span>}
    >
      <div className="grid min-w-0 gap-2">
        <section className="grid grid-cols-1 gap-2 sm:grid-cols-3" aria-label="Resumen de caja">
          {[
            { label: "Ingresos", value: incomeTotal, detail: "Ventas, adelantos y saldos", Icon: ArrowDownLeft, tone: "bg-[#e8eed6] text-[#4f5c24]" },
            { label: "Egresos", value: expenseTotal, detail: "Pagos a proveedores", Icon: ArrowUpRight, tone: "bg-[#f8e8e2] text-mahogany" },
            { label: "Saldo", value: balance, detail: "Ingresos menos egresos", Icon: Scale, tone: "bg-[#f6ead3] text-[#85591c]" },
          ].map(({ label, value, detail, Icon, tone }) => (
            <article className="flex min-w-0 items-center gap-2.5 rounded-lg border border-line bg-white px-3 py-2" key={label} title={detail}>
              <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${tone}`} aria-hidden="true"><Icon className="size-4" strokeWidth={1.8} /></span>
              <p className="m-0 truncate text-[11px] font-semibold uppercase tracking-[.08em] text-muted">{label}</p>
              <strong className="ml-auto text-lg font-semibold tabular-nums text-ink">{money(value)}</strong>
            </article>
          ))}
        </section>

        <CajaFilters filters={{ buscar, periodo: period, dia, desde, hasta }} />

        {!filtered.length ? (
          <div className="rounded-card border border-dashed border-line bg-white px-5 py-8 text-center text-sm font-semibold text-ink">{term ? "No hay movimientos que coincidan" : "No hay movimientos en este período"}</div>
        ) : (
          <div className="overflow-hidden rounded-card border border-line bg-white shadow-card">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse text-left">
                <thead><tr className="border-b border-line bg-[#f8f9fa]"><th className={th}>Fecha</th><th className={th}>Movimiento</th><th className={th}>Referencia</th><th className={th}>Detalle</th><th className={`${th} text-right`}>Ingreso</th><th className={`${th} text-right`}>Egreso</th></tr></thead>
                <tbody>
                  {visible.map((item, index) => (
                    <tr className="border-b border-line/70 text-[13px] text-ink/80 last:border-0 hover:bg-[#f8f9fa]" key={`${item.kind}-${item.reference}-${(page - 1) * 10 + index}`}>
                      <td className="whitespace-nowrap px-4 py-2.5 text-xs tabular-nums">{displayDate(item.date)}</td>
                      <td className="whitespace-nowrap px-4 py-2.5"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${item.expense ? "bg-[#f8e8e2] text-mahogany" : "bg-[#e8eed6] text-[#4f5c24]"}`}>{item.kind}</span></td>
                      <td className="px-4 py-2.5 text-xs text-muted">{item.reference}</td>
                      <td className="px-4 py-2.5">{item.detail}</td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-right text-xs font-semibold tabular-nums text-[#4f5c24]">{item.income ? money(item.income) : "—"}</td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-right text-xs font-semibold tabular-nums text-mahogany">{item.expense ? money(item.expense) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <nav className="flex items-center justify-between gap-2 border-t border-line px-4 py-2 text-xs tabular-nums text-muted" aria-label="Paginación">
              <span>{(page - 1) * 10 + 1}–{Math.min(page * 10, filtered.length)} de {filtered.length}</span>
              <div className="flex items-center gap-2">
                {page > 1 && <Link className={pageButton} href={pageUrl(page - 1)} aria-label="Página anterior"><ChevronLeft className="size-4" aria-hidden="true" /></Link>}
                <span>{page} / {pages}</span>
                {page < pages && <Link className={pageButton} href={pageUrl(page + 1)} aria-label="Página siguiente"><ChevronRight className="size-4" aria-hidden="true" /></Link>}
              </div>
            </nav>
          </div>
        )}
      </div>
    </ModulePage>
  );
}