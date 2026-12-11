"use client";

import { useActionState, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { restockInventoryAction, setStockMinimumAction, type InventoryFormState, type StockMinimumState } from "@/app/inventario/actions";
import { ToastMessage, useToast } from "@/components/toast-provider";
import { usePreserveFormOnError } from "@/components/use-preserve-form-on-error";

type Product = { id: string; codigo: string; nombre: string; stock: number; stockMinimo: number; colores: { id: string; nombre: string; stock: number }[] };
type Supplier = { id: string; nombreRazonSocial: string };
type Movement = { id: string; tipo: string; cantidad: number; notas: string | null; fecha: string; ventaId: string | null; producto: { codigo: string; nombre: string }; productoColor: { nombre: string } | null; proveedor: { nombreRazonSocial: string } | null; usuario: { nombre: string; apellidos: string } };
const label = "grid min-w-0 gap-1.5 text-xs font-semibold text-stone-600";
const input = "h-10 w-full min-w-0 rounded-lg border border-stone-300 bg-white px-3 text-sm font-normal text-ink outline-none focus:border-sage focus:ring-2 focus:ring-sage/20";
const movementLabels: Record<string, string> = { VENTA: "Venta", REPOSICION: "Reposición", AJUSTE: "Ajuste de stock" };

export function InventoryStockTable({ products, isAdmin }: { products: Product[]; isAdmin: boolean }) {
  const [nameFilter, setNameFilter] = useState("");
  const [colorFilter, setColorFilter] = useState("");
  const colors = useMemo(() => Array.from(new Set(products.flatMap((product) => product.colores.map((color) => color.nombre))).values()).sort((a, b) => a.localeCompare(b, "es")), [products]);
  const filtered = products.filter((product) => {
    const matchesName = product.nombre.toLocaleLowerCase("es").includes(nameFilter.trim().toLocaleLowerCase("es"));
    const matchesColor = !colorFilter || product.colores.some((color) => color.nombre === colorFilter);
    return matchesName && matchesColor;
  });

  return (
    <section className="min-w-0 overflow-hidden rounded-xl border border-stone-200 bg-ivory shadow-sm">
      <header className="border-b border-stone-200 px-5 py-4"><h2 className="m-0 text-base font-semibold text-ink">Existencias disponibles</h2><p className="mb-0 mt-1 text-sm text-muted">Consulta el stock total y las existencias por color.</p></header>
      <div className="grid gap-3 border-b border-stone-100 p-4 sm:grid-cols-2">
        <label className={label}>Buscar por nombre<input className={input} type="search" value={nameFilter} onChange={(event) => setNameFilter(event.target.value)} placeholder="Nombre del producto" /></label>
        <label className={label}>Color<select className={input} value={colorFilter} onChange={(event) => setColorFilter(event.target.value)} disabled={!colors.length}><option value="">Todos los colores</option>{colors.map((color) => <option key={color} value={color}>{color}</option>)}</select></label>
      </div>
      <p className="m-0 px-4 py-3 text-xs text-muted" role="status">{filtered.length} {filtered.length === 1 ? "producto" : "productos"}</p>
      <div className="overflow-x-auto"><table className="w-full min-w-[700px] border-collapse text-left"><thead><tr className="border-b border-stone-200 bg-stone-50 text-[10px] uppercase tracking-wider text-muted"><th className="px-4 py-3">Producto</th><th className="px-4 py-3">Código</th><th className="px-4 py-3">Stock total</th><th className="px-4 py-3">Stock por color</th>{isAdmin && <th className="px-4 py-3">Acciones</th>}</tr></thead><tbody>{filtered.length ? filtered.map((product) => {
        const colorsToShow = colorFilter ? product.colores.filter((color) => color.nombre === colorFilter) : product.colores;
        return <tr className="border-b border-stone-100 align-top text-sm last:border-0 hover:bg-sage/5" key={product.id}><td className="px-4 py-3 font-semibold text-ink" data-label="Producto">{product.nombre}</td><td className="px-4 py-3 font-mono text-xs text-muted" data-label="Código">{product.codigo}</td><td className="px-4 py-3" data-label="Stock total"><span className={product.stock <= product.stockMinimo ? "font-bold text-red-700" : "font-semibold text-ink"}>{product.stock}</span> unidades<small className="mt-1 block text-xs text-muted">Stock mínimo: {product.stockMinimo}</small></td><td className="px-4 py-3" data-label="Stock por color">{colorsToShow.length ? <ul className="m-0 grid list-none gap-1 p-0">{colorsToShow.map((color) => <li className="flex max-w-xs justify-between gap-3 rounded-md bg-stone-50 px-2 py-1 text-xs" key={color.id}><span>{color.nombre}</span><strong>{color.stock}</strong></li>)}</ul> : <span className="text-xs text-muted">Sin variantes de color</span>}</td>{isAdmin && <td className="min-w-52 px-4 py-3" data-label="Acciones"><InventoryStockControls product={product} /></td>}</tr>;
      }) : <tr><td colSpan={isAdmin ? 5 : 4} className="p-8 text-center text-sm text-muted">No hay productos que coincidan con estos filtros.</td></tr>}</tbody></table></div>
    </section>
  );
}

export function InventoryMovementsDialog({ movements }: { movements: Movement[] }) {
  const [open, setOpen] = useState(false);
  return <>
    <button className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-sage/30 bg-white px-4 text-sm font-semibold text-sage shadow-sm transition hover:border-sage hover:bg-sage/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage" type="button" onClick={() => setOpen(true)} aria-haspopup="dialog">Ver historial de movimientos</button>
    {open && <div className="fixed inset-0 z-[1200] grid place-items-center overflow-y-auto bg-black/50 p-3 backdrop-blur-sm sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}>
      <section className="flex max-h-[92dvh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-stone-200 bg-ivory shadow-2xl" role="dialog" aria-modal="true" aria-labelledby="inventory-movements-title">
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-stone-200 px-5 py-4 sm:px-7"><div><span className="text-[10px] font-bold uppercase tracking-[.14em] text-sage">Inventario</span><h2 className="mt-1 text-xl font-semibold text-ink" id="inventory-movements-title">Historial de movimientos</h2><p className="mt-1 text-sm text-muted">Ventas, reposiciones y ajustes recientes (máximo 100 movimientos).</p></div><button className="grid size-9 shrink-0 place-items-center rounded-lg border border-stone-200 bg-white text-xl text-stone-600 hover:bg-stone-100" type="button" onClick={() => setOpen(false)} aria-label="Cerrar historial">×</button></header>
        <div className="overflow-auto"><table className="w-full min-w-[760px] border-collapse text-left text-sm"><thead className="sticky top-0"><tr className="border-b border-stone-200 bg-stone-50 text-[10px] uppercase tracking-wider text-muted"><th className="px-4 py-3">Fecha</th><th className="px-4 py-3">Movimiento</th><th className="px-4 py-3">Producto / color</th><th className="px-4 py-3">Cantidad</th><th className="px-4 py-3">Proveedor / venta</th><th className="px-4 py-3">Registrado por</th></tr></thead><tbody>{movements.length ? movements.map((movement) => <tr className="border-b border-stone-100 align-top last:border-0" key={movement.id}><td className="px-4 py-3">{new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeZone: "America/Lima" }).format(new Date(`${movement.fecha.slice(0, 10)}T12:00:00Z`))}</td><td className="px-4 py-3">{movementLabels[movement.tipo] ?? movement.tipo}</td><td className="px-4 py-3">{movement.producto.nombre} ({movement.producto.codigo}){movement.productoColor && <small className="mt-1 block text-xs text-muted">{movement.productoColor.nombre}</small>}</td><td className={`px-4 py-3 font-semibold ${movement.cantidad < 0 ? "text-red-700" : "text-emerald-700"}`}>{movement.cantidad > 0 ? "+" : ""}{movement.cantidad}</td><td className="px-4 py-3">{movement.proveedor?.nombreRazonSocial ?? (movement.ventaId ? "Venta" : "Ajuste interno")}{movement.notas && <small className="mt-1 block text-xs text-muted">{movement.notas}</small>}</td><td className="px-4 py-3">{`${movement.usuario.nombre} ${movement.usuario.apellidos}`.trim()}</td></tr>) : <tr><td colSpan={6} className="p-6 text-center text-sm text-muted">Todavía no se han registrado movimientos.</td></tr>}</tbody></table></div>
      </section>
    </div>}
  </>;
}

export function RestockForm({ products, suppliers, today, onSuccess, onCancel }: { products: Product[]; suppliers: Supplier[]; today: string; onSuccess?: (message: string) => void; onCancel?: () => void }) {
  const [state, formAction, pending] = useActionState(restockInventoryAction, { status: "idle", message: "" } satisfies InventoryFormState);
  const restockForm = usePreserveFormOnError(state);
  const [productId, setProductId] = useState("");
  const handledSuccess = useRef(false);
  const product = products.find((item) => item.id === productId);
  useEffect(() => {
    if (state.status !== "success" || !state.message || !onSuccess || handledSuccess.current) return;
    handledSuccess.current = true;
    onSuccess(state.message);
  }, [state, onSuccess]);
  return (
    <form className="grid grid-cols-1 items-end gap-4 p-5 sm:grid-cols-2 xl:grid-cols-3" action={formAction} ref={restockForm.formRef} onSubmit={restockForm.preserveBeforeSubmit}>
      <label className={label}>Proveedor<select className={input} name="proveedorId" required defaultValue=""><option value="" disabled>Selecciona proveedor</option>{suppliers.map((item) => <option key={item.id} value={item.id}>{item.nombreRazonSocial}</option>)}</select></label>
      <label className={label}>Producto<select className={input} name="productoId" required value={productId} onChange={(event) => setProductId(event.target.value)}><option value="">Selecciona producto</option>{products.map((item) => <option key={item.id} value={item.id}>{item.nombre} ({item.codigo})</option>)}</select></label>
      {product?.colores.length ? <label className={label}>Color<select className={input} name="productoColorId" required defaultValue=""><option value="" disabled>Selecciona color</option>{product.colores.map((color) => <option key={color.id} value={color.id}>{color.nombre} · Stock: {color.stock}</option>)}</select></label> : <input type="hidden" name="productoColorId" value="" />}
      <label className={label}>Cantidad<input className={input} type="number" name="cantidad" min="1" max="99999999" step="1" required /></label>
      <label className={label}>Fecha de ingreso<input className={input} type="date" name="fecha" defaultValue={today} max={today} required /></label>
      <label className={label}>Notas<input className={input} type="text" name="notas" maxLength={300} placeholder="Opcional: número de guía o detalle" /></label>
      <div className="flex flex-wrap items-center gap-2 sm:col-span-2 xl:col-span-3">
        <button className="min-h-10 w-fit rounded-lg bg-sage px-4 text-sm font-semibold text-white transition hover:bg-walnut disabled:opacity-60" type="submit" disabled={!products.length || !suppliers.length || pending}>{pending ? "Registrando…" : "Registrar reposición"}</button>
        {onCancel && <button className="min-h-10 w-fit rounded-lg border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-700 transition hover:bg-stone-50 disabled:opacity-60" type="button" onClick={onCancel} disabled={pending}>Cancelar</button>}
      </div>
      {!suppliers.length && <small className="text-xs text-muted">Primero registra un proveedor.</small>}
      <ToastMessage state={onSuccess && state.status === "success" ? { status: "idle", message: "" } : state} />
    </form>
  );
}

export function RestockDialog({ products, suppliers, today, triggerClass, triggerContent }: { products: Product[]; suppliers: Supplier[]; today: string; triggerClass: string; triggerContent: ReactNode }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const pushToast = useToast();
  const close = () => setOpen(false);
  const handleSuccess = (message: string) => {
    pushToast("success", message);
    close();
    if (pathname === "/inventario") router.refresh();
    else router.push("/inventario");
  };

  return (
    <>
      <button className={triggerClass} type="button" onClick={() => setOpen(true)} aria-haspopup="dialog">{triggerContent}</button>
      {open && <div className="fixed inset-0 z-[1200] grid place-items-center overflow-y-auto bg-black/50 p-3 backdrop-blur-sm sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget) close(); }}>
        <section className="flex max-h-[94dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-stone-200 bg-ivory shadow-2xl" role="dialog" aria-modal="true" aria-labelledby="restock-dialog-title">
          <header className="flex shrink-0 items-start justify-between gap-4 border-b border-stone-200 px-5 py-4 sm:px-7">
            <div><span className="text-[10px] font-bold uppercase tracking-[.14em] text-sage">Control de inventario</span><h2 className="mt-1 text-xl font-semibold tracking-tight text-ink" id="restock-dialog-title">Registrar reposición</h2><p className="mt-1 text-sm text-muted">Indica el proveedor, producto, color, cantidad y fecha de ingreso.</p></div>
            <button className="grid size-9 shrink-0 place-items-center rounded-lg border border-stone-200 bg-white text-xl text-stone-600 transition hover:bg-stone-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage" type="button" onClick={close} aria-label="Cerrar formulario">×</button>
          </header>
          {products.length && suppliers.length ? <div className="overflow-y-auto"><RestockForm products={products} suppliers={suppliers} today={today} onSuccess={handleSuccess} onCancel={close} /></div> : <div className="grid gap-4 p-5 text-sm text-muted"><p className="m-0">{!products.length ? "Registra al menos un producto para ingresar mercadería." : "Registra al menos un proveedor para ingresar mercadería."}</p><button className="min-h-10 w-fit rounded-lg border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-700 transition hover:bg-stone-50" type="button" onClick={close}>Cerrar</button></div>}
        </section>
      </div>}
    </>
  );
}

export function InventoryStockControls({ product }: { product: Product }) {
  const initialState: StockMinimumState = { status: "idle", message: "" };
  const [minimumState, minimumAction, minimumPending] = useActionState(setStockMinimumAction, initialState);
  const minimumForm = usePreserveFormOnError(minimumState);
  const [editingMinimum, setEditingMinimum] = useState(false);

  return (
    <div className="grid min-w-52 gap-2">
      <button type="button" className="min-h-9 rounded-lg bg-sage px-3 text-xs font-semibold text-white transition hover:bg-walnut" onClick={() => setEditingMinimum((open) => !open)} aria-expanded={editingMinimum}>
        {editingMinimum ? "Cancelar" : "Modificar stock mínimo"}
      </button>
      {editingMinimum && <form className="flex flex-wrap items-end gap-2 rounded-lg border border-stone-200 bg-white p-2" action={minimumAction} ref={minimumForm.formRef} onSubmit={minimumForm.preserveBeforeSubmit}>
        <input type="hidden" name="productoId" value={product.id} />
        <label className="grid min-w-0 flex-1 gap-1 text-[11px] font-semibold text-muted">Nuevo stock mínimo<input className="h-9 w-24 rounded-md border border-stone-300 px-2 text-sm text-ink outline-none focus:border-sage focus:ring-2 focus:ring-sage/20" type="number" name="stockMinimo" min="0" max="99999999" step="1" defaultValue={product.stockMinimo} required /></label>
        <button className="min-h-9 rounded-lg border border-sage/30 bg-white px-3 text-xs font-semibold text-sage hover:bg-sage/5 disabled:opacity-60" type="submit" disabled={minimumPending}>{minimumPending ? "Guardando…" : "Guardar"}</button>
      </form>}
      <ToastMessage state={minimumState} />
    </div>
  );
}
