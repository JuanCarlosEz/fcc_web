import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { auth } from "@/auth";
import { ModulePage } from "@/components/module-page";
import { prisma } from "@/lib/prisma";
import { localDayStart, limaToday, money } from "@/lib/caja-period";
import { EstadoPedido } from "@/src/generated/prisma/client";
import { ModuleIcon } from "@/components/module-icon";

export const instant = false;

function shiftDay(day: string, amount: number) {
  const date = new Date(`${day}T12:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

export default async function InicioPage() {
  await connection();
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (!["ADMINISTRADOR", "VENDEDOR"].includes(session.user.role)) redirect("/login");

  const today = limaToday();
  const monthStart = localDayStart(`${today.slice(0, 7)}-01`);
  const weekStart = localDayStart(shiftDay(today, -6));
  const tomorrow = localDayStart(shiftDay(today, 1));
  const [salesSummary, salesCount, clientCount, productCount, openOrders, weeklySales, recentSales] = await Promise.all([
    prisma.venta.aggregate({ where: { creadoEn: { gte: monthStart } }, _sum: { total: true } }),
    prisma.venta.count({ where: { creadoEn: { gte: monthStart } } }),
    prisma.cliente.count(),
    prisma.producto.count(),
    prisma.pedido.count({ where: { estado: { not: EstadoPedido.ENTREGADO } } }),
    prisma.venta.findMany({ where: { creadoEn: { gte: weekStart, lt: tomorrow } }, select: { creadoEn: true, total: true }, orderBy: { creadoEn: "asc" } }),
    prisma.venta.findMany({ take: 5, orderBy: { creadoEn: "desc" }, select: { id: true, codigo: true, creadoEn: true, total: true, cliente: { select: { nombreRazonSocial: true } } } }),
  ]);

  const days = Array.from({ length: 7 }, (_, index) => {
    const date = shiftDay(today, index - 6);
    const total = weeklySales.filter((sale) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima", year: "numeric", month: "2-digit", day: "2-digit" }).format(sale.creadoEn) === date).reduce((sum, sale) => sum + Number(sale.total), 0);
    return { date, total, label: new Intl.DateTimeFormat("es-PE", { weekday: "short", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`)).replace(".", "") };
  });
  const maxDailySale = Math.max(1, ...days.map((day) => day.total));
  const maxMonthlySale = Number(salesSummary._sum.total ?? 0);
  const displayName = session.user.name ?? "equipo";

  return (
    <ModulePage title="Inicio" activeHref="/inicio" subtitle={`Hola, ${displayName}. Aquí tienes el movimiento de tu mueblería.`}>
      <div className="grid gap-4">
        <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Indicadores del negocio">
          <article className="flex min-w-0 items-center gap-3 rounded-xl border border-stone-200 bg-ivory p-4 shadow-sm"><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-oak/40 text-sm font-bold text-walnut" aria-hidden="true">S/</span><div className="min-w-0"><p className="mb-1 text-xs font-semibold text-muted">Ventas del mes</p><strong className="block truncate text-xl font-semibold tracking-tight text-ink">{money(maxMonthlySale)}</strong><small className="text-[11px] text-muted">{salesCount} ventas registradas</small></div></article>
          <article className="flex min-w-0 items-center gap-3 rounded-xl border border-stone-200 bg-ivory p-4 shadow-sm"><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-sage/10 text-sage" aria-hidden="true"><ModuleIcon name="clients" /></span><div className="min-w-0"><p className="mb-1 text-xs font-semibold text-muted">Clientes</p><strong className="block truncate text-xl font-semibold tracking-tight text-ink">{clientCount}</strong><small className="text-[11px] text-muted">Registros en la cartera</small></div></article>
          <article className="flex min-w-0 items-center gap-3 rounded-xl border border-stone-200 bg-ivory p-4 shadow-sm"><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-sage/10 text-sage" aria-hidden="true"><ModuleIcon name="products" /></span><div className="min-w-0"><p className="mb-1 text-xs font-semibold text-muted">Productos</p><strong className="block truncate text-xl font-semibold tracking-tight text-ink">{productCount}</strong><small className="text-[11px] text-muted">En el catálogo</small></div></article>
          <article className="flex min-w-0 items-center gap-3 rounded-xl border border-stone-200 bg-ivory p-4 shadow-sm"><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-sage/10 text-sage" aria-hidden="true"><ModuleIcon name="orders" /></span><div className="min-w-0"><p className="mb-1 text-xs font-semibold text-muted">Pedidos activos</p><strong className="block truncate text-xl font-semibold tracking-tight text-ink">{openOrders}</strong><small className="text-[11px] text-muted">Pendientes de entrega</small></div></article>
        </section>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(300px,1fr)]">
          <section className="min-w-0 rounded-xl border border-stone-200 bg-ivory p-4 shadow-sm sm:p-5">
            <header className="flex items-start justify-between gap-3"><div><span className="text-[10px] font-bold tracking-widest text-muted">VENTAS</span><h2 className="mb-0 mt-1 text-base font-semibold text-ink">Actividad de la semana</h2><p className="mb-0 mt-1 text-xs text-muted">Importes de ventas confirmadas · últimos 7 días</p></div><Link className="shrink-0 rounded-lg bg-sage/10 px-3 py-2 text-xs font-semibold text-sage hover:bg-sage/15" href="/ventas">Ver ventas</Link></header>
            <div className="mt-5 flex items-baseline gap-2"><strong className="text-2xl font-semibold tracking-tight text-ink">{money(days.reduce((sum, day) => sum + day.total, 0))}</strong><span className="text-xs text-muted">Total de la semana</span></div>
            <div className="overflow-x-auto"><svg className="mt-3 block h-auto w-full min-w-[430px]" viewBox="0 0 700 230" role="img" aria-label="Gráfico de barras de las ventas de los últimos siete días">
              {[0, 1, 2, 3].map((line) => <line key={line} x1="36" x2="686" y1={170 - line * 42} y2={170 - line * 42} stroke="#e9eee8" strokeWidth="1" />)}
              {days.map((day, index) => {
                const height = day.total ? Math.max(5, (day.total / maxDailySale) * 126) : 3;
                const x = 65 + index * 91;
                return <g key={day.date}><rect x={x} y={170 - height} width="36" height={height} rx="8" fill={index === days.length - 1 ? "#b6885c" : "#78927d"} /><text x={x + 18} y="205" fill="#758178" fontSize="10" textAnchor="middle">{day.label}</text></g>;
              })}
            </svg></div>
          </section>

          <section className="min-w-0 rounded-xl border border-stone-200 bg-ivory p-4 shadow-sm sm:p-5">
            <header className="flex items-start justify-between gap-3"><div><span className="text-[10px] font-bold tracking-widest text-muted">ACTIVIDAD</span><h2 className="mb-0 mt-1 text-base font-semibold text-ink">Ventas recientes</h2><p className="mb-0 mt-1 text-xs text-muted">Últimas operaciones registradas</p></div><Link className="shrink-0 rounded-lg bg-sage/10 px-3 py-2 text-xs font-semibold text-sage" href="/ventas">Todas</Link></header>
            {recentSales.length ? <ul className="my-4 grid list-none p-0">{recentSales.map((sale) => <li className="grid grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-2 border-b border-stone-100 py-3 last:border-0" key={sale.id}><span className="grid size-8 place-items-center rounded-lg bg-sage/10 text-sage" aria-hidden="true">↗</span><div className="grid min-w-0 gap-1"><strong className="truncate text-xs text-ink">{sale.cliente.nombreRazonSocial}</strong><small className="truncate text-[10px] text-muted">{sale.codigo} · {new Intl.DateTimeFormat("es-PE", { dateStyle: "short", timeStyle: "short", timeZone: "America/Lima" }).format(sale.creadoEn)}</small></div><b className="whitespace-nowrap text-xs text-sage">{money(Number(sale.total))}</b></li>)}</ul> : <div className="px-2 py-8 text-center text-sm text-muted"><strong>Aún no hay ventas.</strong><p>Cuando registres una venta, aparecerá aquí.</p></div>}
          </section>
        </div>

        <section className="rounded-xl border border-stone-200 bg-ivory p-4 shadow-sm sm:p-5"><header><span className="text-[10px] font-bold tracking-widest text-muted">ACCESOS DIRECTOS</span><h2 className="mb-4 mt-1 text-base font-semibold text-ink">¿Qué necesitas hacer?</h2></header><div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
          <Link className="grid min-w-0 grid-cols-[2rem_1fr] items-center gap-x-2 rounded-lg border border-stone-200 bg-white p-3 transition hover:-translate-y-0.5 hover:border-sage/40 hover:bg-sage/5" href="/ventas/nueva"><span className="row-span-2 grid size-8 place-items-center rounded-lg bg-sage/10 text-lg text-sage" aria-hidden="true">＋</span><strong className="truncate text-xs text-ink">Registrar venta</strong><small className="truncate text-[10px] text-muted">Atender una compra en tienda</small></Link>
          <Link className="grid min-w-0 grid-cols-[2rem_1fr] items-center gap-x-2 rounded-lg border border-stone-200 bg-white p-3 transition hover:-translate-y-0.5 hover:border-sage/40 hover:bg-sage/5" href="/pedidos/nuevo"><span className="row-span-2 grid size-8 place-items-center rounded-lg bg-sage/10 text-lg text-sage" aria-hidden="true">＋</span><strong className="truncate text-xs text-ink">Crear pedido</strong><small className="truncate text-[10px] text-muted">Un mueble a medida</small></Link>
          <Link className="grid min-w-0 grid-cols-[2rem_1fr] items-center gap-x-2 rounded-lg border border-stone-200 bg-white p-3 transition hover:-translate-y-0.5 hover:border-sage/40 hover:bg-sage/5" href="/clientes/nuevo"><span className="row-span-2 grid size-8 place-items-center rounded-lg bg-sage/10 text-lg text-sage" aria-hidden="true">＋</span><strong className="truncate text-xs text-ink">Agregar cliente</strong><small className="truncate text-[10px] text-muted">Guardar sus datos de contacto</small></Link>
          <Link className="grid min-w-0 grid-cols-[2rem_1fr] items-center gap-x-2 rounded-lg border border-stone-200 bg-white p-3 transition hover:-translate-y-0.5 hover:border-sage/40 hover:bg-sage/5" href="/productos/nuevo"><span className="row-span-2 grid size-8 place-items-center rounded-lg bg-sage/10 text-lg text-sage" aria-hidden="true">＋</span><strong className="truncate text-xs text-ink">Nuevo producto</strong><small className="truncate text-[10px] text-muted">Ampliar el catálogo</small></Link>
        </div></section>
      </div>
    </ModulePage>
  );
}
