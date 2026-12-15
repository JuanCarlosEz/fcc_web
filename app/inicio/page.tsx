import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { auth } from "@/auth";
import { ModulePage } from "@/components/module-page";
import { ClientCreateDialog } from "@/components/client-create-dialog";
import { QuoteCreateDialog, SaleCreateDialog } from "@/components/transaction-create-dialogs";
import { PedidoCreateDialog } from "@/components/pedido-create-dialog";
import { ProductCreateDialog } from "@/components/product-form-dialog";
import { RestockDialog } from "@/components/inventory-controls";
import { prisma } from "@/lib/prisma";
import { limaToday, money } from "@/lib/caja-period";
import { getNextProductCode } from "@/lib/product-code";
import { ModuleIcon, type ModuleIconName } from "@/components/module-icon";

export const instant = false;

function KpiCard({
  label, value, hint, tone = "sage", icon,
}: {
  label: string; value: string; hint?: string;
  tone?: "sage" | "amber" | "rose" | "ink"; icon: ModuleIconName;
}) {
  const tones: Record<string, string> = {
    sage:  "bg-sage/10 text-sage",
    amber: "bg-amber-100 text-amber-700",
    rose:  "bg-rose-100 text-rose-700",
    ink:   "bg-stone-100 text-ink",
  };
  return (
    <div className="animate-fade-up flex min-w-0 items-center gap-3 rounded-xl border border-stone-200 bg-white p-3 shadow-sm">
      <span className={`grid size-9 shrink-0 place-items-center rounded-lg ${tones[tone]}`}>
        <ModuleIcon name={icon} className="size-5" />
      </span>
      <div className="min-w-0">
        <p className="mb-0 text-[10px] font-bold tracking-widest text-muted uppercase">{label}</p>
        <p className="mb-0 mt-0.5 truncate text-base font-semibold text-ink tabular-nums">{value}</p>
        {hint && <p className="mb-0 mt-0.5 truncate text-[10px] text-muted">{hint}</p>}
      </div>
    </div>
  );
}

export default async function InicioPage() {
  await connection();
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (!["ADMINISTRADOR", "VENDEDOR"].includes(session.user.role)) redirect("/login");
  const isAdmin = session.user.role === "ADMINISTRADOR";

  const today = limaToday();

  const [recentSales, clients, productRecords, todaySales, lowStockCount, recentQuotes] = await Promise.all([
    prisma.venta.findMany({
      where: isAdmin ? {} : { vendedorId: session.user.id },
      take: 5,
      orderBy: { creadoEn: "desc" },
      select: {
        id: true, codigo: true, creadoEn: true, total: true,
        cliente: { select: { nombreRazonSocial: true } },
      },
    }),
    prisma.cliente.findMany({
      orderBy: { nombreRazonSocial: "asc" },
      select: { id: true, nombreRazonSocial: true, tipoDocumento: true, numeroDocumento: true },
    }),
    prisma.producto.findMany({
      where: { stock: { gt: 0 } },
      orderBy: { nombre: "asc" },
      select: {
        id: true, codigo: true, nombre: true, precio: true, stock: true,
        colores: { select: { id: true, nombre: true, stock: true }, orderBy: { nombre: "asc" } },
      },
    }),
    prisma.venta.aggregate({
      where: {
        ...(isAdmin ? {} : { vendedorId: session.user.id }),
        creadoEn: {
          gte: new Date(`${today}T00:00:00-05:00`),
          lt:  new Date(`${today}T23:59:59-05:00`),
        },
      },
      _sum: { total: true },
      _count: { _all: true },
    }),
    prisma.producto.count({ where: { stock: { lte: 5 } } }),
    isAdmin ? Promise.resolve([]) : prisma.cotizacion.findMany({
      where: { vendedorId: session.user.id },
      take: 4,
      orderBy: { creadoEn: "desc" },
      select: { id: true, codigo: true, estado: true, total: true, creadoEn: true, cliente: { select: { nombreRazonSocial: true } } },
    }),
  ]);

  const products = productRecords.map((p) => ({ ...p, precio: p.precio.toFixed(2) }));

  let categories: { id: string; nombre: string }[] = [];
  let suggestedCode = "";
  let restockProducts: {
    id: string; codigo: string; nombre: string; stock: number;
    stockMinimo: number; colores: { id: string; nombre: string; stock: number }[];
  }[] = [];
  let suppliers: { id: string; nombreRazonSocial: string }[] = [];

  if (isAdmin) {
    [categories, suggestedCode, restockProducts, suppliers] = await Promise.all([
      prisma.categoriaProducto.findMany({ orderBy: { nombre: "asc" }, select: { id: true, nombre: true } }),
      getNextProductCode(),
      prisma.producto.findMany({
        orderBy: { nombre: "asc" },
        select: {
          id: true, codigo: true, nombre: true, stock: true, stockMinimo: true,
          colores: { select: { id: true, nombre: true, stock: true }, orderBy: { nombre: "asc" } },
        },
      }),
      prisma.proveedor.findMany({
        where: { activo: true },
        select: { id: true, nombreRazonSocial: true },
        orderBy: { nombreRazonSocial: "asc" },
      }),
    ]);
  }

  const displayName =
    session.user.name?.trim().split(/\s+/)[0] ||
    session.user.email?.split("@")[0] ||
    "equipo";

  const now = new Date();
  const limaHour = Number(new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone: "America/Lima" }).format(now));
  const greeting = limaHour < 12 ? "Buenos días" : limaHour < 19 ? "Buenas tardes" : "Buenas noches";
  const fechaLarga = new Intl.DateTimeFormat("es-PE", {
    weekday: "long", day: "numeric", month: "long", timeZone: "America/Lima",
  }).format(now);

  type QuickLink = {
    label: string; description: string; href: string; icon: ModuleIconName; primary?: boolean;
  };

  const primaryLinks: QuickLink[] = [
    { label: "Generar venta", description: "Registrar una compra", href: "/ventas/nueva", icon: "sales", primary: true },
    { label: "Generar cotización", description: "Preparar una proforma", href: "/cotizaciones/nueva", icon: "quotes", primary: true },
    { label: "Generar pedido", description: "Registrar un mueble a medida", href: "/pedidos/nuevo", icon: "orders", primary: true },
  ];

  const secondaryLinks: QuickLink[] = [
    { label: "Agregar cliente", description: "Registrar datos de contacto", href: "/clientes/nuevo", icon: "clients" },
    { label: "Ver productos", description: "Consultar el catálogo", href: "/productos", icon: "products" },
    { label: "Ver inventario", description: "Consultar existencias", href: "/inventario", icon: "inventory" },
    ...(isAdmin ? [
      { label: "Agregar producto", description: "Ampliar el catálogo", href: "/productos/nuevo", icon: "products" as const },
      { label: "Ingresar reposición", description: "Actualizar existencias", href: "/inventario#reposicion", icon: "inventory" as const },
    ] : []),
  ];

  const renderQuickLink = (item: QuickLink) => {
    const cardClass =
      "quick-card group flex min-h-20 min-w-0 items-center gap-3 rounded-xl border p-3 text-left shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2 motion-reduce:transform-none motion-reduce:transition-none " +
      (item.primary
        ? "border-sage/30 bg-gradient-to-br from-white to-sage/5"
        : "border-stone-200 bg-white");

    const content = (
      <>
        <span className="quick-icon grid size-10 shrink-0 place-items-center rounded-xl bg-sage/10 text-sage transition-transform duration-200 group-hover:scale-105 group-hover:-rotate-3 motion-reduce:transition-none">
          <ModuleIcon name={item.icon} className="size-5" />
        </span>
        <span className="grid min-w-0 gap-1">
          <strong className="text-sm font-semibold text-ink">{item.label}</strong>
          <small className="text-[11px] leading-4 text-muted">{item.description}</small>
        </span>
        <span className="quick-arrow ml-auto shrink-0 text-lg text-stone-400 transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden="true">›</span>
      </>
    );

    const shared = {
      triggerClass: cardClass,
      triggerContent: content,
      successRedirect: item.href.replace(/\/nuevo$|\/nueva$/, ""),
    };

    switch (item.label) {
      case "Agregar cliente":
        return <ClientCreateDialog key={item.label} {...shared} />;
      case "Generar venta":
        return <SaleCreateDialog key={item.label} clients={clients} products={products} {...shared} />;
      case "Generar cotización":
        return <QuoteCreateDialog key={item.label} clients={clients} products={products} today={limaToday()} {...shared} />;
      case "Generar pedido":
        return <PedidoCreateDialog key={item.label} clients={clients} {...shared} />;
      case "Agregar producto":
        return <ProductCreateDialog key={item.label} suggestedCode={suggestedCode} categories={categories} {...shared} />;
      case "Ingresar reposición":
        return <RestockDialog key={item.label} products={restockProducts} suppliers={suppliers} today={limaToday()} {...shared} />;
      default:
        return <Link className={cardClass} href={item.href} key={item.label}>{content}</Link>;
    }
  };

  return (
    <ModulePage
      title="Inicio"
      activeHref="/inicio"
      hidePageHeading
    >
      <div className="grid gap-7">
        <header className="animate-fade-in flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="m-0 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">{greeting}, {displayName}</h1>
            <p className="mb-0 mt-1 text-sm capitalize text-muted">{fechaLarga}</p>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full bg-sage/10 px-3 py-1.5 text-xs font-semibold text-sage" aria-label={`Sesión iniciada como ${isAdmin ? "Administrador" : "Vendedor"}`}>
            <span className="pulse-soft size-2 rounded-full bg-sage" aria-hidden="true" />
            {isAdmin ? "Administrador" : "Vendedor"}
          </span>
        </header>

        <section aria-label="Resumen del día" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            icon="sales"
            label="Ventas hoy"
            value={String(todaySales._count._all)}
            hint={isAdmin ? "registradas en el día" : "tuyas hoy"}
            tone="sage"
          />
          <KpiCard
            icon="quotes"
            label="Monto hoy"
            value={money(Number(todaySales._sum.total ?? 0))}
            hint={isAdmin ? "total facturado hoy" : "facturado por ti hoy"}
            tone="ink"
          />
          <KpiCard
            icon="clients"
            label="Clientes"
            value={String(clients.length)}
            hint="en el catálogo"
            tone="amber"
          />
          <KpiCard
            icon="inventory"
            label="Stock bajo"
            value={String(lowStockCount)}
            hint={lowStockCount > 0 ? "productos por reponer" : "todo en orden"}
            tone={lowStockCount > 0 ? "rose" : "sage"}
          />
        </section>

        <section aria-labelledby="primary-heading">
          <h2 id="primary-heading" className="mb-3 text-base font-semibold tracking-tight text-ink">Acciones principales</h2>
          <nav className="stagger grid auto-rows-fr grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3" aria-label="Acciones principales">
            {primaryLinks.map(renderQuickLink)}
          </nav>
        </section>

        <section aria-labelledby="quick-access-heading">
          <h2 id="quick-access-heading" className="mb-3 text-base font-semibold tracking-tight text-ink">Acciones frecuentes</h2>
          <nav className="stagger grid auto-rows-fr grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3" aria-label="Acciones frecuentes">
            {secondaryLinks.map(renderQuickLink)}
          </nav>
        </section>

        <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(17rem,1fr)]">
          <section className="min-w-0 rounded-xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5" aria-labelledby="recent-sales-heading">
            <header className="flex items-center justify-between gap-3">
              <div>
                <span className="text-[10px] font-bold tracking-widest text-muted">ACTIVIDAD RECIENTE</span>
                <h2 id="recent-sales-heading" className="mb-0 mt-1 text-base font-semibold text-ink">Ventas recientes</h2>
                <p className="mb-0 mt-1 text-xs text-muted">{isAdmin ? "Últimas ventas de todos los usuarios" : "Tus últimas ventas registradas"}</p>
              </div>
              <Link className="shrink-0 rounded-lg bg-sage/10 px-3 py-2 text-xs font-semibold text-sage transition hover:bg-sage/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage" href="/ventas">Ver todas</Link>
            </header>

            {recentSales.length ? <ol className="my-3 grid list-none gap-0 p-0">
              {recentSales.map((sale, idx) => {
                const inicial = sale.cliente.nombreRazonSocial.trim().charAt(0).toUpperCase();
                return <li key={sale.id} className="animate-fade-up grid grid-cols-[2.25rem_minmax(0,1fr)_auto] items-center gap-3 rounded-lg border-b border-stone-100 px-1 py-3 last:border-0 transition-colors hover:bg-sage/5" style={{ animationDelay: `${idx * 45}ms` }}>
                  <span className="grid size-9 place-items-center rounded-full bg-sage/10 text-xs font-bold text-sage" aria-hidden="true">{inicial}</span>
                  <div className="grid min-w-0 gap-0.5"><strong className="truncate text-xs font-semibold text-ink">{sale.cliente.nombreRazonSocial}</strong><small className="truncate text-[10px] text-muted">{sale.codigo} · {new Intl.DateTimeFormat("es-PE", { dateStyle: "short", timeStyle: "short", timeZone: "America/Lima" }).format(sale.creadoEn)}</small></div>
                  <b className="whitespace-nowrap text-xs font-semibold text-sage tabular-nums">{money(Number(sale.total))}</b>
                </li>;
              })}
            </ol> : <div className="my-3 grid min-h-40 place-items-center gap-3 rounded-lg border border-dashed border-stone-200 px-4 py-6 text-center">
              <span className="grid size-10 place-items-center rounded-full bg-sage/10 text-xl text-sage" aria-hidden="true"><ModuleIcon name="sales" className="size-5" /></span>
              <div><strong className="block text-sm text-ink">Aún no hay ventas</strong><p className="mb-0 mt-1 text-xs text-muted">Cuando registres una venta, aparecerá aquí.</p></div>
              <SaleCreateDialog clients={clients} products={products} successRedirect="/ventas" triggerClass="rounded-lg bg-sage px-4 py-2 text-xs font-semibold text-white transition hover:bg-walnut focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2" triggerContent="Registrar primera venta" />
            </div>}
          </section>

          {isAdmin ? <section className="grid content-start gap-3 rounded-xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5" aria-labelledby="stock-alert-heading">
            <header className="flex items-start justify-between gap-3"><div><span className="text-[10px] font-bold tracking-widest text-muted">INVENTARIO</span><h2 id="stock-alert-heading" className="mb-0 mt-1 text-base font-semibold text-ink">Productos con stock bajo</h2></div><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${lowStockCount > 0 ? "bg-rose-50 text-rose-700" : "bg-sage/10 text-sage"}`}>{lowStockCount}</span></header>
            {lowStockCount > 0 ? <ul className="m-0 grid list-none gap-2 p-0">{restockProducts.filter((product) => product.stock <= 5).slice(0, 4).map((product) => <li key={product.id} className="flex min-w-0 items-center justify-between gap-3 border-b border-stone-100 py-2 last:border-0"><span className="min-w-0"><strong className="block truncate text-xs font-semibold text-ink">{product.nombre}</strong><small className="font-mono text-[10px] text-muted">{product.codigo}</small></span><span className="whitespace-nowrap text-right text-xs"><strong className="text-rose-700">{product.stock}</strong><small className="block text-[10px] text-muted">mín. {product.stockMinimo}</small></span></li>)}</ul> : <p className="m-0 rounded-lg bg-sage/5 px-3 py-4 text-sm text-muted">No hay productos que requieran reposición.</p>}
            <div className="flex flex-wrap gap-2"><Link className="inline-flex min-h-9 items-center rounded-lg border border-stone-200 px-3 text-xs font-semibold text-ink transition hover:border-sage/40 hover:bg-sage/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage" href="/inventario#reposicion">Ver inventario</Link>{lowStockCount > 0 && <RestockDialog products={restockProducts} suppliers={suppliers} today={limaToday()} triggerClass="inline-flex min-h-9 items-center rounded-lg bg-sage px-3 text-xs font-semibold text-white transition hover:bg-walnut focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2" triggerContent="Reponer" />}</div>
          </section> : <section className="grid content-start gap-3 rounded-xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5" aria-labelledby="recent-quotes-heading">
            <header><span className="text-[10px] font-bold tracking-widest text-muted">SEGUIMIENTO</span><h2 id="recent-quotes-heading" className="mb-0 mt-1 text-base font-semibold text-ink">Tus cotizaciones recientes</h2></header>
            {recentQuotes.length ? <ul className="m-0 grid list-none gap-2 p-0">{recentQuotes.map((quote) => <li key={quote.id} className="flex min-w-0 items-center justify-between gap-3 border-b border-stone-100 py-2 last:border-0"><span className="min-w-0"><strong className="block truncate text-xs font-semibold text-ink">{quote.cliente.nombreRazonSocial}</strong><small className="font-mono text-[10px] text-muted">{quote.codigo}</small></span><span className="shrink-0 text-right"><strong className="block text-xs text-sage">{money(Number(quote.total))}</strong><small className="text-[10px] text-muted">{quote.estado === "ELABORADA" ? "Elaborada" : quote.estado === "ACEPTADA" ? "Aceptada" : quote.estado === "CONVERTIDA" ? "Convertida" : "Rechazada"}</small></span></li>)}</ul> : <div className="grid min-h-32 place-items-center gap-2 rounded-lg border border-dashed border-stone-200 px-3 py-4 text-center"><p className="m-0 text-sm text-muted">Todavía no tienes cotizaciones.</p><QuoteCreateDialog clients={clients} products={products} today={today} successRedirect="/cotizaciones" triggerClass="rounded-lg bg-sage px-3 py-2 text-xs font-semibold text-white transition hover:bg-walnut focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2" triggerContent="Crear cotización" /></div>}
            <Link className="inline-flex min-h-9 items-center self-start rounded-lg border border-stone-200 px-3 text-xs font-semibold text-ink transition hover:border-sage/40 hover:bg-sage/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage" href="/cotizaciones">Ver cotizaciones</Link>
          </section>}
        </div>
      </div>
    </ModulePage>
  );
}
