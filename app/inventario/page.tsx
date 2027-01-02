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
    <ModulePage
      title="Inventario"
      activeHref="/inventario"
      toolbar={isAdmin ? <div className="flex flex-wrap items-center gap-2">
        <InventoryMovementsDialog movements={movements.map((movement) => ({ ...movement, fecha: movement.fecha.toISOString() }))} />
        <RestockDialog products={products} suppliers={suppliers} today={limaToday()} triggerClass="inline-flex min-h-10 items-center justify-center gap-2 rounded-[9px] bg-sage px-4 text-[13px] font-semibold text-white shadow-sm transition-colors hover:bg-sage-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2" triggerContent={<><Boxes className="size-4" strokeWidth={1.8} aria-hidden="true" /> Registrar reposición</>} />
      </div> : undefined}
    >
      <div className="grid min-w-0 gap-2">
        <section className="grid grid-cols-2 gap-2 lg:grid-cols-4" aria-label="Resumen del inventario">
          {[
            { label: "Productos", value: products.length, detail: "Registrados en catálogo", Icon: Boxes, tone: "bg-[#e6eef2] text-sage" },
            { label: "Unidades", value: totalStock, detail: "Stock total actual", Icon: PackageCheck, tone: "bg-[#e8eed6] text-[#4f5c24]" },
            { label: "Stock bajo", value: alerts.length, detail: "Productos por reponer", Icon: TriangleAlert, tone: alerts.length ? "bg-[#f8e8e2] text-mahogany" : "bg-[#f3f4f6] text-muted" },
            { label: "Colores", value: colorVariants, detail: "Variantes registradas", Icon: Layers3, tone: "bg-[#f6ead3] text-[#85591c]" },
          ].map(({ label, value, detail, Icon, tone }) => (
            <article className="flex min-w-0 items-center gap-2.5 rounded-lg border border-line bg-white px-3 py-2" key={label} title={detail}>
              <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${tone}`} aria-hidden="true"><Icon className="size-4" strokeWidth={1.8} /></span>
              <p className="m-0 truncate text-[11px] font-semibold uppercase tracking-[.08em] text-muted">{label}</p>
              <strong className="ml-auto text-lg font-semibold tabular-nums text-ink">{value}</strong>
            </article>
          ))}
        </section>

        {alerts.length > 0 && (
          <section className="flex max-h-20 flex-wrap items-center gap-1.5 overflow-y-auto rounded-lg border border-[#eadcbf] bg-[#fbf3e4] px-3 py-2 text-xs text-[#77531a]" aria-label="Alertas de stock mínimo">
            <TriangleAlert className="size-4 shrink-0" strokeWidth={1.8} aria-hidden="true" />
            <strong className="mr-1 font-semibold">Por reponer:</strong>
            {alerts.map((item) => <span className="inline-flex items-center gap-1.5 rounded-md bg-white/70 px-2 py-1" key={item.id}><span className="font-semibold text-ink">{item.nombre}</span><span className="tabular-nums">{item.stock} / mín. {item.stockMinimo}</span></span>)}
          </section>
        )}

        <InventoryStockTable products={products} isAdmin={isAdmin} />
      </div>
    </ModulePage>
  );
}