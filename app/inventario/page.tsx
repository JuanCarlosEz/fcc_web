import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { auth } from "@/auth";
import { ModulePage } from "@/components/module-page";
import { InventoryMovementsDialog, InventoryStockTable, RestockDialog } from "@/components/inventory-controls";
import { limaToday } from "@/lib/caja-period";
import { prisma } from "@/lib/prisma";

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

  return (
    <ModulePage title="Inventario" activeHref="/inventario" subtitle="Consulta existencias por producto y color, alertas de stock bajo y movimientos." toolbar={<div className="flex flex-wrap gap-2">{isAdmin && <><RestockDialog products={products} suppliers={suppliers} today={limaToday()} triggerClass="inline-flex min-h-10 items-center justify-center rounded-lg bg-sage px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-walnut focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2" triggerContent="Registrar reposición" /><InventoryMovementsDialog movements={movements.map((movement) => ({ ...movement, fecha: movement.fecha.toISOString() }))} /></>}</div>}>
      <div className="grid min-w-0 gap-4">
        {alerts.length > 0 && <section className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-950" aria-label="Alertas de stock mínimo"><header className="flex items-start gap-3"><span className="grid size-8 shrink-0 place-items-center rounded-full bg-amber-200 font-bold text-amber-900" aria-hidden="true">!</span><div><h2 className="m-0 text-sm font-semibold">Alertas de stock</h2><p className="mb-0 mt-1 text-sm text-amber-900">{alerts.length} producto(s) tienen existencias iguales o inferiores al mínimo configurado.</p></div></header><ul className="mb-0 mt-3 grid gap-2 pl-11 text-sm">{alerts.map((item) => <li key={item.id}><strong>{item.nombre}</strong> <span className="text-amber-800">{item.stock} disponible(s) · mínimo {item.stockMinimo}</span></li>)}</ul></section>}
        <InventoryStockTable products={products} isAdmin={isAdmin} />
      </div>
    </ModulePage>
  );
}
