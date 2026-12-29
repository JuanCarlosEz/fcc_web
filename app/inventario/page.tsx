import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { auth } from "@/auth";
import { ModulePage } from "@/components/module-page";
import { InventoryMovementsDialog, InventoryStockTable, RestockDialog } from "@/components/inventory-controls";
import { limaToday } from "@/lib/caja-period";
import { prisma } from "@/lib/prisma";
import { Boxes, PackageCheck, TriangleAlert, Layers3 } from "lucide-react";

export const instant = false;

export default function InventarioPage() {
  return (
    <Suspense fallback={<div className="grid min-h-60 place-items-center p-6 text-sm text-muted" role="status">Cargando inventario…</div>}>
      <InventarioPageContent />
    </Suspense>
  );
}

async function InventarioPageContent() {
  await connection();
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (!["ADMINISTRADOR", "VENDEDOR"].includes(session.user.role)) redirect("/inicio");
  const isAdmin = session.user.role === "ADMINISTRADOR";
  const [records, suppliers, movements] = await Promise.all([
    prisma.producto.findMany({ select: { id: true, codigo: true, nombre: true, stock: true, stockMinimo: true, colores: { select: { id: true, nombre: true, stock: true }, orderBy: { nombre: "asc" } } }, orderBy: { nombre: "asc" } }),
    isAdmin ? prisma.proveedor.findMany({ where: { activo: true }, select: { id: true, nombreRazonSocial: true }, orderBy: { nombreRazonSocial: "asc" } }) : Promise.resolve([]),
    isAdmin ? prisma.movimientoInventario.findMany({ take: 100, orderBy: [{ fecha: "desc" }, { creadoEn: "desc" }], include: { producto: { select: { codigo: true, nombre: true } }, productoColor: { select: { nombre: true } }, proveedor: { select: { nombreRazonSocial: true } }, usuario: { select: { nombre: true, apellidos: true } } } }) : Promise.resolve([]),
  ]);
  const products = records.map((product) => ({ ...product, colores: product.colores.map((color) => ({ ...color })) }));
  const alerts = products.filter((product) => product.stock <= product.stockMinimo);
  const totalStock = products.reduce((sum, product) => sum + product.stock, 0);
  const colorVariants = products.reduce((sum, product) => sum + product.colores.length, 0);

  return (
    <ModulePage title="Inventario" activeHref="/inventario" hidePageHeading>
      <div className="grid min-w-0 gap-4">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0"><p className="mb-1 text-[10px] font-bold uppercase tracking-[.14em] text-sage">Almacén</p><h1 className="m-0 text-xl font-semibold tracking-tight text-ink sm:text-2xl">Inventario y existencias</h1><p className="mb-0 mt-1 text-sm text-muted">Consulta el stock por producto y color, y revisa las alertas de reposición.</p></div>
          {isAdmin && <div className="flex flex-wrap gap-2">
            <RestockDialog products={products} suppliers={suppliers} today={limaToday()} triggerClass="inline-flex min-h-10 items-center justify-center gap-2 rounded-[9px] bg-sage px-4 text-[13px] font-semibold text-white shadow-sm transition-colors hover:bg-sage-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2" triggerContent={<><Boxes className="size-4" strokeWidth={1.8} aria-hidden="true" /> Registrar reposición</>} />
            <InventoryMovementsDialog movements={movements.map((movement) => ({ ...movement, fecha: movement.fecha.toISOString() }))} />
          </div>}
        </header>

        <section className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4" aria-label="Resumen del inventario">
          {[
            { label: "Productos", value: products.length, detail: "registrados en catálogo", Icon: Boxes, tone: "bg-[#e6eef2] text-sage" },
            { label: "Unidades disponibles", value: totalStock, detail: "stock total actual", Icon: PackageCheck, tone: "bg-[#e8eed6] text-[#4f5c24]" },
            { label: "Stock bajo", value: alerts.length, detail: "productos por reponer", Icon: TriangleAlert, tone: alerts.length ? "bg-[#f8e8e2] text-mahogany" : "bg-[#f3f4f6] text-muted" },
            { label: "Variantes de color", value: colorVariants, detail: "colores registrados", Icon: Layers3, tone: "bg-[#f6ead3] text-[#85591c]" },
          ].map(({ label, value, detail, Icon, tone }) => <article className="flex min-w-0 items-center gap-3 rounded-xl border border-line bg-white p-3 shadow-[0_1px_2px_rgba(16,24,40,.04)]" key={label}><span className={`grid size-10 shrink-0 place-items-center rounded-xl ${tone}`} aria-hidden="true"><Icon className="size-5" strokeWidth={1.8} /></span><div className="min-w-0"><p className="m-0 text-[11px] font-semibold uppercase tracking-[.08em] text-muted">{label}</p><strong className="block text-lg font-semibold leading-6 tabular-nums text-ink">{value}</strong><small className="text-xs text-muted">{detail}</small></div></article>)}
        </section>

        {alerts.length > 0 && <section className="rounded-xl border border-[#eadcbf] bg-[#fbf3e4] p-3.5 text-[#77531a] sm:p-4" aria-label="Alertas de stock mínimo"><header className="flex items-start gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#f6e4b9] text-[#85591c]" aria-hidden="true"><TriangleAlert className="size-[18px]" strokeWidth={1.8} /></span><div className="min-w-0"><h2 className="m-0 text-sm font-semibold">Revisión de existencias</h2><p className="mb-0 mt-1 text-sm text-[#8a6422]">{alerts.length} producto(s) alcanzaron o están por debajo de su stock mínimo.</p></div></header><ul className="mb-0 mt-3 grid gap-2 sm:grid-cols-2">{alerts.map((item) => <li className="flex min-w-0 items-center justify-between gap-3 rounded-lg border border-[#eadcbf]/70 bg-white/65 px-3 py-2 text-xs" key={item.id}><strong className="truncate text-ink">{item.nombre}</strong><span className="shrink-0 tabular-nums text-[#8a6422]">{item.stock} / mín. {item.stockMinimo}</span></li>)}</ul></section>}
        <InventoryStockTable products={products} isAdmin={isAdmin} />
      </div>
    </ModulePage>
  );
}
