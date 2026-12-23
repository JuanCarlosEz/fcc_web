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
import { ArrowUpRight, ChevronRight } from "lucide-react";  

export const instant = false;

function KpiCard({
  label, value, hint, tone = "sage", icon,
}: {
  label: string; value: string; hint?: string;
  tone?: "sage" | "alert" | "ok"; icon: ModuleIconName;
}) {
  const styles = {
    sage: { card: "border-line bg-ivory", icon: "bg-sage/10 text-sage", value: "text-ink" },
    alert: { card: "border-mahogany/30 bg-mahogany/[.05]", icon: "bg-mahogany text-white", value: "text-mahogany" },
    ok: { card: "border-olive/30 bg-olive/[.06]", icon: "bg-olive text-white", value: "text-olive" },
  }[tone];
  return (
    <div className={`animate-fade-up flex min-w-0 items-center justify-between gap-3 rounded-card border px-3.5 py-3 shadow-card ${styles.card}`}>
      <div className="min-w-0">
        <p className="m-0 text-[11px] font-semibold uppercase tracking-[.08em] text-muted">{label}</p>
        <p className={`m-0 mt-0.5 truncate text-xl font-semibold leading-tight tracking-tight tabular-nums ${styles.value}`}>{value}</p>
        {hint && <p className="m-0 truncate text-xs text-muted">{hint}</p>}
      </div>
      <span className={`grid size-9 shrink-0 place-items-center rounded-lg ${styles.icon}`}>
        <ModuleIcon name={icon} className="size-[18px]" />
      </span>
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
  const btnPrimary = "inline-flex min-h-10 items-center justify-center rounded-md bg-sage px-4 text-[13px] font-semibold text-white shadow-sm transition-colors hover:bg-sage-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2";
  const btnGhost = "inline-flex min-h-10 items-center justify-center rounded-md border border-line bg-ivory px-3.5 text-[13px] font-semibold text-ink transition-colors hover:bg-fresno focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage";
  const renderQuickLink = (item: QuickLink, variant: "main" | "list") => {
    const cardClass =
      variant === "main"
        ? "group flex w-full min-w-0 items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors hover:bg-sage/[.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage"
        : "group flex w-full min-w-0 items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left transition-colors hover:bg-fresno focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage";

    const content = variant === "main" ? (
      <>
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-sage text-white">
          <ModuleIcon name={item.icon} className="size-5" />
        </span>
        <span className="grid min-w-0 flex-1">
          <strong className="truncate text-sm font-semibold text-ink">{item.label}</strong>
          <small className="truncate text-xs text-muted">{item.description}</small>
        </span>
        <ArrowUpRight className="size-4 shrink-0 text-sage/40 transition-colors group-hover:text-sage" strokeWidth={2} aria-hidden="true" />
      </>
    ) : (
      <>
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-sage/10 text-sage">
          <ModuleIcon name={item.icon} className="size-[18px]" />
        </span>
        <span className="grid min-w-0 flex-1">
          <strong className="truncate text-[13px] font-semibold text-ink">{item.label}</strong>
          <small className="truncate text-xs text-muted">{item.description}</small>
        </span>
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

  const roleLabel = isAdmin ? "Administrador" : "Vendedor";
  const quoteStatus: Record<string, string> = { ELABORADA: "Elaborada", ACEPTADA: "Aceptada", CONVERTIDA: "Convertida" };

  return (
    <ModulePage title="Inicio" activeHref="/inicio" hidePageHeading>
      <div className="grid gap-2.5">


      <section aria-label="Resumen del día" className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
      <KpiCard icon="sales" label="Ventas hoy" value={String(todaySales._count._all)} hint={isAdmin ? "registradas en el día" : "tuyas hoy"} />
          <KpiCard icon="cash" label="Monto hoy" value={money(Number(todaySales._sum.total ?? 0))} hint={isAdmin ? "total facturado hoy" : "facturado por ti hoy"} />
          <KpiCard icon="clients" label="Clientes" value={String(clients.length)} hint="en el catálogo" />
          <KpiCard icon="inventory" label="Stock bajo" value={String(lowStockCount)} hint={lowStockCount > 0 ? "productos por reponer" : "todo en orden"} tone={lowStockCount > 0 ? "alert" : "ok"} />
        </section>

        <div className="grid items-stretch gap-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
          <section className="min-w-0 rounded-card border border-line bg-ivory p-2 shadow-card" aria-labelledby="primary-heading">
            <h2 id="primary-heading" className="m-0 px-3 pb-1 pt-1.5 text-[11px] font-semibold uppercase tracking-[.14em] text-muted">Acciones principales</h2>
            <nav className="grid gap-0.5" aria-label="Acciones principales">
              {primaryLinks.map((item) => renderQuickLink(item, "main"))}
            </nav>
          </section>

          <section className="min-w-0 rounded-card border border-line bg-ivory p-2 shadow-card" aria-labelledby="quick-access-heading">
            <h2 id="quick-access-heading" className="m-0 px-3 pb-1 pt-1.5 text-[11px] font-semibold uppercase tracking-[.14em] text-muted">Acciones frecuentes</h2>
            <nav className="grid gap-0.5 sm:grid-cols-2" aria-label="Acciones frecuentes">
              {secondaryLinks.map((item) => renderQuickLink(item, "list"))}
            </nav>
          </section>
        </div>

        <div className="grid min-w-0 gap-2 lg:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)]">
        <section className="min-w-0 rounded-card border border-line bg-ivory p-3 shadow-card" aria-labelledby="recent-sales-heading">
            <header className="flex items-start justify-between gap-3">
              <div>
                <h2 id="recent-sales-heading" className="m-0 mt-1 text-[17px] font-semibold tracking-tight text-ink">Ventas recientes</h2>
                <p className="m-0 mt-0.5 text-xs text-muted">{isAdmin ? "Últimas ventas de todos los usuarios" : "Tus últimas ventas registradas"}</p>
              </div>
              <Link className={`${btnGhost} min-h-9 shrink-0 text-xs no-underline`} href="/ventas">Ver todas</Link>
            </header>

            {recentSales.length ? (
              <ol className="mb-0 mt-2 grid list-none gap-0 p-0">
                {recentSales.map((sale, idx) => {
                  const inicial = sale.cliente.nombreRazonSocial.trim().charAt(0).toUpperCase();
                  return (
                    <li key={sale.id} className="animate-fade-up grid grid-cols-[2.25rem_minmax(0,1fr)_auto] items-center gap-3 border-b border-line/70 px-1 py-2 transition-colors last:border-0 hover:bg-fresno/60" style={{ animationDelay: `${idx * 45}ms` }}>
                      <span className="grid size-9 place-items-center rounded-full bg-sage/10 text-xs font-semibold text-sage" aria-hidden="true">{inicial}</span>
                      <div className="grid min-w-0 gap-0.5">
                        <strong className="truncate text-[13px] font-semibold text-ink">{sale.cliente.nombreRazonSocial}</strong>
                        <small className="truncate text-xs text-muted">{sale.codigo} · {new Intl.DateTimeFormat("es-PE", { dateStyle: "short", timeStyle: "short", timeZone: "America/Lima" }).format(sale.creadoEn)}</small>
                      </div>
                      <b className="whitespace-nowrap text-[13px] font-semibold text-ink tabular-nums">{money(Number(sale.total))}</b>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <div className="mt-4 grid min-h-40 place-items-center gap-3 rounded-lg border border-dashed border-line px-4 py-6 text-center">
                <span className="grid size-11 place-items-center rounded-lg bg-sage/10 text-sage" aria-hidden="true"><ModuleIcon name="sales" className="size-5" /></span>
                <div>
                  <strong className="block text-sm font-semibold text-ink">Aún no hay ventas</strong>
                  <p className="m-0 mt-1 text-xs text-muted">Cuando registres una venta, aparecerá aquí.</p>
                </div>
                <SaleCreateDialog clients={clients} products={products} successRedirect="/ventas" triggerClass={btnPrimary} triggerContent="Registrar primera venta" />
              </div>
            )}
          </section>

          {isAdmin ? (
            <section className="grid content-start gap-1.5 rounded-card border border-line bg-ivory p-3 shadow-card" aria-labelledby="stock-alert-heading">
              <header className="flex items-start justify-between gap-3">
                <div>
                  <h2 id="stock-alert-heading" className="m-0 mt-1 text-[17px] font-semibold tracking-tight text-ink">Productos con stock bajo</h2>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${lowStockCount > 0 ? "bg-mahogany text-white" : "bg-olive text-white"}`}>{lowStockCount}</span>
              </header>
              {lowStockCount > 0 ? (
                <ul className="m-0 grid list-none gap-0 p-0">
                  {restockProducts.filter((product) => product.stock <= 5).slice(0, 4).map((product) => (
                    <li key={product.id} className="flex min-w-0 items-center justify-between gap-3 border-b border-line/70 py-2 last:border-0">
                      <span className="min-w-0">
                        <strong className="block truncate text-[13px] font-semibold text-ink">{product.nombre}</strong>
                        <small className="font-mono text-xs text-muted">{product.codigo}</small>
                      </span>
                      <span className="whitespace-nowrap text-right">
                        <strong className="text-[13px] font-semibold text-mahogany">{product.stock}</strong>
                        <small className="block text-xs text-muted">mín. {product.stockMinimo}</small>
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="m-0 rounded-lg bg-sage/5 px-3 py-4 text-sm text-muted">No hay productos que requieran reposición.</p>
              )}
              <div className="flex flex-wrap gap-2">
                <Link className={`${btnGhost} no-underline`} href="/inventario#reposicion">Ver inventario</Link>
                {lowStockCount > 0 && <RestockDialog products={restockProducts} suppliers={suppliers} today={limaToday()} triggerClass={btnPrimary} triggerContent="Reponer" />}
              </div>
            </section>
          ) : (
            <section className="grid content-start gap-3 rounded-card border border-line bg-ivory p-5 shadow-card" aria-labelledby="recent-quotes-heading">
              <header>
                <h2 id="recent-quotes-heading" className="m-0 text-[15px] font-semibold tracking-tight text-ink">Tus cotizaciones recientes</h2>
              </header>
              {recentQuotes.length ? (
                <ul className="m-0 grid list-none gap-0 p-0">
                  {recentQuotes.map((quote) => (
                    <li key={quote.id} className="flex min-w-0 items-center justify-between gap-3 border-b border-line/70 py-2.5 last:border-0">
                      <span className="min-w-0">
                        <strong className="block truncate text-[13px] font-semibold text-ink">{quote.cliente.nombreRazonSocial}</strong>
                        <small className="font-mono text-xs text-muted">{quote.codigo}</small>
                      </span>
                      <span className="shrink-0 text-right">
                        <strong className="block text-[13px] font-semibold text-ink tabular-nums">{money(Number(quote.total))}</strong>
                        <small className="text-xs text-muted">{quoteStatus[quote.estado] ?? "Rechazada"}</small>
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="grid min-h-32 place-items-center gap-2 rounded-lg border border-dashed border-line px-3 py-4 text-center">
                  <p className="m-0 text-sm text-muted">Todavía no tienes cotizaciones.</p>
                  <QuoteCreateDialog clients={clients} products={products} today={today} successRedirect="/cotizaciones" triggerClass={btnPrimary} triggerContent="Crear cotización" />
                </div>
              )}
              <Link className={`${btnGhost} self-start no-underline`} href="/cotizaciones">Ver cotizaciones</Link>
            </section>
          )}
        </div>
      </div>
      </ModulePage>
  );
}
