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

export default async function InicioPage() {
  await connection();
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (!["ADMINISTRADOR", "VENDEDOR"].includes(session.user.role)) redirect("/login");
  const isAdmin = session.user.role === "ADMINISTRADOR";

  const [recentSales, clients, productRecords] = await Promise.all([
    prisma.venta.findMany({ where: isAdmin ? {} : { vendedorId: session.user.id }, take: 5, orderBy: { creadoEn: "desc" }, select: { id: true, codigo: true, creadoEn: true, total: true, cliente: { select: { nombreRazonSocial: true } } } }),
    prisma.cliente.findMany({ orderBy: { nombreRazonSocial: "asc" }, select: { id: true, nombreRazonSocial: true, tipoDocumento: true, numeroDocumento: true } }),
    prisma.producto.findMany({ where: { stock: { gt: 0 } }, orderBy: { nombre: "asc" }, select: { id: true, codigo: true, nombre: true, precio: true, stock: true, colores: { select: { id: true, nombre: true, stock: true }, orderBy: { nombre: "asc" } } } }),
  ]);
  const products = productRecords.map((product) => ({ ...product, precio: product.precio.toFixed(2) }));
  let categories: { id: string; nombre: string }[] = [];
  let suggestedCode = "";
  let restockProducts: { id: string; codigo: string; nombre: string; stock: number; stockMinimo: number; colores: { id: string; nombre: string; stock: number }[] }[] = [];
  let suppliers: { id: string; nombreRazonSocial: string }[] = [];
  if (isAdmin) {
    [categories, suggestedCode, restockProducts, suppliers] = await Promise.all([
      prisma.categoriaProducto.findMany({ orderBy: { nombre: "asc" }, select: { id: true, nombre: true } }),
      getNextProductCode(),
      prisma.producto.findMany({ orderBy: { nombre: "asc" }, select: { id: true, codigo: true, nombre: true, stock: true, stockMinimo: true, colores: { select: { id: true, nombre: true, stock: true }, orderBy: { nombre: "asc" } } } }),
      prisma.proveedor.findMany({ where: { activo: true }, select: { id: true, nombreRazonSocial: true }, orderBy: { nombreRazonSocial: "asc" } }),
    ]);
  }
  const displayName = session.user.name?.trim().split(/\s+/)[0] || session.user.email?.split("@")[0] || "equipo";
  const quickLinks: { label: string; description: string; href: string; icon: ModuleIconName }[] = [
    { label: "Agregar cliente", description: "Registrar datos de contacto", href: "/clientes/nuevo", icon: "clients" },
    { label: "Ver productos", description: "Consultar el catálogo", href: "/productos", icon: "products" },
    { label: "Generar venta", description: "Registrar una compra", href: "/ventas/nueva", icon: "sales" },
    { label: "Generar cotización", description: "Preparar una proforma", href: "/cotizaciones/nueva", icon: "quotes" },
    { label: "Generar pedido", description: "Registrar un mueble a medida", href: "/pedidos/nuevo", icon: "orders" },
    { label: "Ver inventario", description: "Consultar existencias", href: "/inventario", icon: "inventory" },
    ...(isAdmin ? [
      { label: "Agregar producto", description: "Ampliar el catálogo", href: "/productos/nuevo", icon: "products" as const },
      { label: "Ingresar reposición", description: "Actualizar existencias", href: "/inventario#reposicion", icon: "inventory" as const },
    ] : []),
  ];

  return (
    <ModulePage title="Inicio" activeHref="/inicio" subtitle={`¡Hola, ${displayName}! ¿Qué te gustaría hacer hoy?`}>
      <div className="grid gap-4">
        <section className="rounded-2xl border border-stone-200 bg-gradient-to-br from-[#fffdf8] via-ivory to-[#f1e8da] p-5 shadow-sm sm:p-6" aria-labelledby="quick-access-heading">
          <header className="mb-4"><span className="text-[10px] font-bold tracking-[.16em] text-sage">ACCESOS DIRECTOS</span><h2 className="mb-0 mt-1 text-lg font-semibold tracking-tight text-ink" id="quick-access-heading">Acciones frecuentes</h2></header>
          <nav className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Accesos directos">
            {quickLinks.map((item) => {
              const triggerClass = "group flex min-h-28 min-w-0 items-center gap-4 rounded-xl border border-stone-200 bg-white p-4 text-left shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-sage/50 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2";
              const content = <><span className="grid size-12 shrink-0 place-items-center rounded-xl bg-sage/10 text-sage transition group-hover:bg-sage group-hover:text-white"><ModuleIcon name={item.icon} className="size-6" /></span><span className="grid min-w-0 gap-1"><strong className="text-sm font-semibold text-ink">{item.label}</strong><small className="text-xs leading-5 text-muted">{item.description}</small></span><span className="ml-auto shrink-0 text-lg text-stone-400 transition group-hover:translate-x-0.5 group-hover:text-sage" aria-hidden="true">›</span></>;
              if (item.label === "Agregar cliente") return <ClientCreateDialog key={item.label} triggerClass={triggerClass} triggerContent={content} successRedirect="/clientes" />;
              if (item.label === "Generar venta") return <SaleCreateDialog key={item.label} clients={clients} products={products} successRedirect="/ventas" triggerClass={triggerClass} triggerContent={content} />;
              if (item.label === "Generar cotización") return <QuoteCreateDialog key={item.label} clients={clients} products={products} today={limaToday()} successRedirect="/cotizaciones" triggerClass={triggerClass} triggerContent={content} />;
              if (item.label === "Generar pedido") return <PedidoCreateDialog key={item.label} clients={clients} successRedirect="/pedidos" triggerClass={triggerClass} triggerContent={content} />;
              if (item.label === "Agregar producto") return <ProductCreateDialog key={item.label} suggestedCode={suggestedCode} categories={categories} successRedirect="/productos" triggerClass={triggerClass} triggerContent={content} />;
              if (item.label === "Ingresar reposición") return <RestockDialog key={item.label} products={restockProducts} suppliers={suppliers} today={limaToday()} triggerClass={triggerClass} triggerContent={content} />;
              return <Link className={triggerClass} href={item.href} key={item.label}>{content}</Link>;
            })}
          </nav>
        </section>

        <section className="min-w-0 rounded-xl border border-stone-200 bg-ivory p-4 shadow-sm sm:p-5">
            <header className="flex items-start justify-between gap-3"><div><span className="text-[10px] font-bold tracking-widest text-muted">ACTIVIDAD RECIENTE</span><h2 className="mb-0 mt-1 text-base font-semibold text-ink">Ventas recientes</h2><p className="mb-0 mt-1 text-xs text-muted">{isAdmin ? "Últimas ventas de todos los usuarios" : "Tus últimas ventas registradas"}</p></div><Link className="shrink-0 rounded-lg bg-sage/10 px-3 py-2 text-xs font-semibold text-sage" href="/ventas">Ver todas</Link></header>
            {recentSales.length ? <ul className="my-4 grid list-none p-0">{recentSales.map((sale) => <li className="grid grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-2 border-b border-stone-100 py-3 last:border-0" key={sale.id}><span className="grid size-8 place-items-center rounded-lg bg-sage/10 text-sage" aria-hidden="true">↗</span><div className="grid min-w-0 gap-1"><strong className="truncate text-xs text-ink">{sale.cliente.nombreRazonSocial}</strong><small className="truncate text-[10px] text-muted">{sale.codigo} · {new Intl.DateTimeFormat("es-PE", { dateStyle: "short", timeStyle: "short", timeZone: "America/Lima" }).format(sale.creadoEn)}</small></div><b className="whitespace-nowrap text-xs text-sage">{money(Number(sale.total))}</b></li>)}</ul> : <div className="px-2 py-8 text-center text-sm text-muted"><strong>Aún no hay ventas.</strong><p>Cuando registres una venta, aparecerá aquí.</p></div>}
        </section>

      </div>
    </ModulePage>
  );
}
