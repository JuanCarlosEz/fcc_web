import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { auth } from "@/auth";
import { ModulePage } from "@/components/module-page";
import { InventoryStockControls, RestockForm } from "@/components/inventory-controls";
import { displayDate, limaToday } from "@/lib/caja-period";
import { prisma } from "@/lib/prisma";
import { CollapsiblePanel } from "@/components/collapsible-panel";

export const instant = false;

const movementLabels: Record<string, string> = { VENTA: "Venta", REPOSICION: "Reposición", AJUSTE: "Ajuste de stock" };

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
    <ModulePage title="Inventario" activeHref="/inventario" subtitle="Consulta existencias por producto y color, alertas de stock bajo y el historial de movimientos." toolbar={<div className="flex flex-wrap gap-2">{isAdmin && <><a className="rounded-lg px-3 py-2 text-sm font-semibold text-sage hover:bg-sage/5" href="/productos/nuevo">Agregar producto o colores</a><a className="rounded-lg px-3 py-2 text-sm font-semibold text-sage hover:bg-sage/5" href="/proveedores">Administrar proveedores</a></>}</div>}>
      <div className="grid min-w-0 gap-4">
        {alerts.length > 0 && <section className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-950" aria-label="Alertas de stock mínimo"><header className="flex items-start gap-3"><span className="grid size-8 shrink-0 place-items-center rounded-full bg-amber-200 font-bold text-amber-900" aria-hidden="true">!</span><div><h2 className="m-0 text-sm font-semibold">Alertas de stock</h2><p className="mb-0 mt-1 text-sm text-amber-900">{alerts.length} producto(s) tienen existencias iguales o inferiores al mínimo configurado.</p></div></header><ul className="mb-0 mt-3 grid gap-2 pl-11 text-sm">{alerts.map((item) => <li key={item.id}><strong>{item.nombre}</strong> <span className="text-amber-800">{item.stock} disponible(s) · mínimo {item.stockMinimo}</span></li>)}</ul></section>}
        <CollapsiblePanel title="Existencias disponibles" description="El stock por color se mantiene actualizado al confirmar ventas y reposiciones.">
          <div className="overflow-x-auto"><table className="w-full min-w-[700px] border-collapse text-left"><thead><tr className="border-b border-stone-200 bg-stone-50 text-[10px] uppercase tracking-wider text-muted"><th className="px-4 py-3">Producto</th><th className="px-4 py-3">Código</th><th className="px-4 py-3">Stock total</th><th className="px-4 py-3">Stock por color</th>{isAdmin && <th className="px-4 py-3">Acciones</th>}</tr></thead><tbody>{products.map((product) => <tr className="border-b border-stone-100 align-top text-sm last:border-0 hover:bg-sage/5" key={product.id}><td className="px-4 py-3 font-semibold text-ink" data-label="Producto">{product.nombre}</td><td className="px-4 py-3 font-mono text-xs text-muted" data-label="Código">{product.codigo}</td><td className="px-4 py-3" data-label="Stock total"><span className={product.stock <= product.stockMinimo ? "font-bold text-red-700" : "font-semibold text-ink"}>{product.stock}</span> unidades<small className="mt-1 block text-xs text-muted">Stock mínimo: {product.stockMinimo}</small></td><td className="px-4 py-3" data-label="Stock por color">{product.colores.length ? <ul className="m-0 grid list-none gap-1 p-0">{product.colores.map((color) => <li className="flex max-w-xs justify-between gap-3 rounded-md bg-stone-50 px-2 py-1 text-xs" key={color.id}><span>{color.nombre}</span><strong>{color.stock}</strong></li>)}</ul> : <span className="text-xs text-muted">Sin variantes de color</span>}</td>{isAdmin && <td className="min-w-52 px-4 py-3" data-label="Acciones"><InventoryStockControls product={product} /></td>}</tr>)}</tbody></table></div>
        </CollapsiblePanel>

        {isAdmin && <section id="reposicion" className="scroll-mt-24 overflow-hidden rounded-xl border border-stone-200 bg-ivory shadow-sm"><header className="border-b border-stone-200 px-5 py-4"><h2 className="m-0 text-base font-semibold text-ink">Registrar reposición</h2><p className="mb-0 mt-1 text-sm text-muted">Indica el proveedor, producto, color, cantidad y fecha de ingreso.</p></header>{products.length && suppliers.length ? <RestockForm products={products} suppliers={suppliers} today={limaToday()} /> : <p className="m-0 p-5 text-sm text-muted">Registra al menos un producto y un proveedor para ingresar mercadería.</p>}</section>}

        {isAdmin && <section className="overflow-hidden rounded-xl border border-stone-200 bg-ivory shadow-sm"><header className="border-b border-stone-200 px-5 py-4"><h2 className="m-0 text-base font-semibold text-ink">Movimientos de inventario</h2><p className="mb-0 mt-1 text-sm text-muted">Ventas, reposiciones y ajustes recientes (máximo 100 movimientos).</p></header><div className="overflow-x-auto"><table className="w-full min-w-[760px] border-collapse text-left text-sm"><thead><tr className="border-b border-stone-200 bg-stone-50 text-[10px] uppercase tracking-wider text-muted"><th className="px-4 py-3">Fecha</th><th className="px-4 py-3">Movimiento</th><th className="px-4 py-3">Producto / color</th><th className="px-4 py-3">Cantidad</th><th className="px-4 py-3">Proveedor / venta</th><th className="px-4 py-3">Registrado por</th></tr></thead><tbody>{movements.length ? movements.map((movement) => <tr className="border-b border-stone-100 align-top last:border-0" key={movement.id}><td className="px-4 py-3" data-label="Fecha">{displayDate(new Date(`${movement.fecha.toISOString().slice(0, 10)}T12:00:00Z`))}</td><td className="px-4 py-3" data-label="Movimiento">{movementLabels[movement.tipo]}</td><td className="px-4 py-3" data-label="Producto / color">{movement.producto.nombre} ({movement.producto.codigo}){movement.productoColor && <small className="mt-1 block text-xs text-muted">{movement.productoColor.nombre}</small>}</td><td className={`px-4 py-3 font-semibold ${movement.cantidad < 0 ? "text-red-700" : "text-emerald-700"}`} data-label="Cantidad">{movement.cantidad > 0 ? "+" : ""}{movement.cantidad}</td><td className="px-4 py-3" data-label="Proveedor / venta">{movement.proveedor?.nombreRazonSocial ?? (movement.ventaId ? "Venta" : "Ajuste interno")}{movement.notas && <small className="mt-1 block text-xs text-muted">{movement.notas}</small>}</td><td className="px-4 py-3" data-label="Registrado por">{`${movement.usuario.nombre} ${movement.usuario.apellidos}`.trim()}</td></tr>) : <tr><td colSpan={6} className="p-6 text-center text-sm text-muted">Todavía no se han registrado movimientos.</td></tr>}</tbody></table></div></section>}
      </div>
    </ModulePage>
  );
}
