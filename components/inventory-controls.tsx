"use client";

import { useActionState, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Check, ChevronDown, History, Palette, Pencil, Search, X } from "lucide-react";
import { restockInventoryAction, setStockMinimumAction, type InventoryFormState, type StockMinimumState } from "@/app/inventario/actions";
import { ToastMessage, useToast } from "@/components/toast-provider";
import { usePreserveFormOnError } from "@/components/use-preserve-form-on-error";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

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
  const query = nameFilter.trim().toLocaleLowerCase("es");
  const filtered = products.filter((product) => {
    const matchesName = !query || product.nombre.toLocaleLowerCase("es").includes(query) || product.codigo.toLocaleLowerCase("es").includes(query);
    const matchesColor = !colorFilter || product.colores.some((color) => color.nombre === colorFilter);
    return matchesName && matchesColor;
  });
  const hasFilters = Boolean(query || colorFilter);
  const iconLeft = "pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8b9298]";

  return (
    <section className="grid min-w-0 gap-3" aria-labelledby="inventory-stock-title">
      <header className="flex flex-wrap items-end justify-between gap-2"><div><h2 className="m-0 text-lg font-semibold tracking-tight text-ink" id="inventory-stock-title">Existencias disponibles</h2><p className="mb-0 mt-1 text-xs text-muted">Consulta el total y las variantes por color.</p></div><span className="rounded-full bg-[#f3f4f6] px-2.5 py-1 text-xs font-medium tabular-nums text-muted" role="status">{filtered.length} de {products.length} productos</span></header>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center" role="search" aria-label="Filtros de inventario">
        <div className="relative min-w-0 flex-1"><label className="sr-only" htmlFor="inventory-search">Buscar producto por nombre o código</label><Search className={iconLeft} strokeWidth={1.75} aria-hidden="true" /><Input id="inventory-search" style={{ paddingLeft: "2.25rem" }} type="search" value={nameFilter} onChange={(event) => setNameFilter(event.target.value)} placeholder="Buscar por nombre o código…" /></div>
        <div className="relative sm:w-56"><label className="sr-only" htmlFor="inventory-color">Filtrar por color</label><Palette className={iconLeft} strokeWidth={1.75} aria-hidden="true" /><Select id="inventory-color" style={{ paddingLeft: "2.25rem", paddingRight: "2.25rem" }} value={colorFilter} onChange={(event) => setColorFilter(event.target.value)} disabled={!colors.length}><option value="">Todos los colores</option>{colors.map((color) => <option key={color} value={color}>{color}</option>)}</Select><ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-[#8b9298]" strokeWidth={1.75} aria-hidden="true" /></div>
        {hasFilters && <button className="inline-flex h-10 shrink-0 items-center justify-center gap-1 rounded-lg border-0 bg-transparent px-2.5 text-xs font-semibold text-sage transition-colors hover:bg-sage/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage" type="button" onClick={() => { setNameFilter(""); setColorFilter(""); }}><X className="size-3.5" strokeWidth={2} aria-hidden="true" /> Limpiar</button>}
      </div>
      {products.length === 0 ? <div className="grid place-items-center gap-2 rounded-card border border-dashed border-line bg-white px-5 py-10 text-center"><span className="text-sm font-semibold text-ink">Aún no hay productos en inventario</span><p className="m-0 text-xs text-muted">Los productos registrados aparecerán aquí con sus existencias.</p></div> : !filtered.length ? <div className="grid place-items-center gap-2 rounded-card border border-dashed border-line bg-white px-5 py-10 text-center"><span className="text-sm font-semibold text-ink">No hay productos que coincidan</span><p className="m-0 text-xs text-muted">Cambia el nombre, código o color del filtro.</p></div> :
        <div className="overflow-x-auto rounded-card border border-line bg-white shadow-card"><table className="w-full min-w-[760px] border-collapse text-left"><thead><tr className="border-b border-line bg-[#f8f9fa] text-[10px] uppercase tracking-[.08em] text-muted"><th className="px-4 py-3 font-semibold">Producto</th><th className="px-4 py-3 font-semibold">Stock total</th><th className="px-4 py-3 font-semibold">Stock por color</th>{isAdmin && <th className="w-52 px-4 py-3 font-semibold">Stock mínimo</th>}</tr></thead><tbody>{filtered.map((product) => {
          const colorsToShow = colorFilter ? product.colores.filter((color) => color.nombre === colorFilter) : product.colores;
          return <tr className="border-b border-line/70 align-top text-[13px] text-ink/80 transition-colors last:border-0 hover:bg-[#f8f9fa]" key={product.id}><td className="px-4 py-3.5"><strong className="block font-semibold text-ink">{product.nombre}</strong><span className="mt-1 inline-flex rounded bg-[#f3f4f6] px-1.5 py-0.5 font-mono text-[10px] text-muted">{product.codigo}</span></td><td className="px-4 py-3.5"><span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums ${product.stock <= product.stockMinimo ? "bg-[#f8e8e2] text-mahogany" : "bg-[#e8eed6] text-[#4f5c24]"}`}>{product.stock} uds.</span><small className="mt-1.5 block text-[11px] text-muted">Mínimo: {product.stockMinimo}</small></td><td className="px-4 py-3.5">{colorsToShow.length ? <ul className="m-0 flex max-w-md flex-wrap gap-1.5 p-0">{colorsToShow.map((color) => <li className="inline-flex list-none items-center gap-2 rounded-lg border border-line bg-[#fafaf8] px-2.5 py-1.5 text-xs" key={color.id}><span>{color.nombre}</span><strong className="rounded-md bg-white px-1.5 py-0.5 tabular-nums text-ink">{color.stock}</strong></li>)}</ul> : <span className="text-xs text-muted">Sin variantes de color</span>}</td>{isAdmin && <td className="px-4 py-3.5"><InventoryStockControls product={product} /></td>}</tr>;
        })}</tbody></table></div>}
    </section>
  );
}

export function InventoryMovementsDialog({ movements }: { movements: Movement[] }) {
  const [open, setOpen] = useState(false);
  return <>
    <button className="inline-flex min-h-10 items-center justify-center gap-2 rounded-[9px] border border-[#d9d0bd] bg-white px-4 text-[13px] font-semibold text-ink shadow-sm transition-colors hover:border-sage hover:bg-[#f8f9fa] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2" type="button" onClick={() => setOpen(true)} aria-haspopup="dialog"><History className="size-4 text-sage" strokeWidth={1.8} aria-hidden="true" /> Historial de movimientos</button>
    {open && <div className="fixed inset-0 z-[1200] grid place-items-center overflow-y-auto bg-black/50 p-3 backdrop-blur-sm sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}>
      <section className="flex max-h-[92dvh] w-full max-w-6xl flex-col overflow-hidden rounded-xl border border-line bg-white shadow-2xl" role="dialog" aria-modal="true" aria-labelledby="inventory-movements-title">
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-6"><div><span className="text-[10px] font-bold uppercase tracking-[.14em] text-sage">Inventario</span><h2 className="mt-1 text-lg font-semibold tracking-tight text-ink" id="inventory-movements-title">Historial de movimientos</h2><p className="mt-1 text-sm text-muted">Ventas, reposiciones y ajustes recientes · máximo 100 movimientos.</p></div><button className="grid size-9 shrink-0 place-items-center rounded-lg border border-line bg-white text-muted transition hover:bg-[#f3f4f6] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage" type="button" onClick={() => setOpen(false)} aria-label="Cerrar historial"><X className="size-4" aria-hidden="true" /></button></header>
        <div className="overflow-auto"><table className="w-full min-w-[760px] border-collapse text-left text-[13px]"><thead className="sticky top-0"><tr className="border-b border-line bg-[#f8f9fa] text-[10px] uppercase tracking-[.08em] text-muted"><th className="px-4 py-3 font-semibold">Fecha</th><th className="px-4 py-3 font-semibold">Movimiento</th><th className="px-4 py-3 font-semibold">Producto / color</th><th className="px-4 py-3 font-semibold">Cantidad</th><th className="px-4 py-3 font-semibold">Proveedor / venta</th><th className="px-4 py-3 font-semibold">Registrado por</th></tr></thead><tbody>{movements.length ? movements.map((movement) => <tr className="border-b border-line/70 align-top last:border-0 hover:bg-[#f8f9fa]" key={movement.id}><td className="whitespace-nowrap px-4 py-3 text-xs text-muted">{new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeZone: "America/Lima" }).format(new Date(`${movement.fecha.slice(0, 10)}T12:00:00Z`))}</td><td className="px-4 py-3"><span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${movement.tipo === "VENTA" ? "bg-[#f8e8e2] text-mahogany" : "bg-[#e8eed6] text-[#4f5c24]"}`}>{movementLabels[movement.tipo] ?? movement.tipo}</span></td><td className="px-4 py-3 font-medium text-ink">{movement.producto.nombre}<small className="mt-0.5 block font-mono text-[10px] text-muted">{movement.producto.codigo}{movement.productoColor ? ` · ${movement.productoColor.nombre}` : ""}</small></td><td className={`px-4 py-3 font-semibold tabular-nums ${movement.cantidad < 0 ? "text-mahogany" : "text-[#4f5c24]"}`}>{movement.cantidad > 0 ? "+" : ""}{movement.cantidad}</td><td className="px-4 py-3">{movement.proveedor?.nombreRazonSocial ?? (movement.ventaId ? "Venta" : "Ajuste interno")}{movement.notas && <small className="mt-1 block text-xs text-muted">{movement.notas}</small>}</td><td className="px-4 py-3">{`${movement.usuario.nombre} ${movement.usuario.apellidos}`.trim()}</td></tr>) : <tr><td colSpan={6} className="p-8 text-center text-sm text-muted">Todavía no se han registrado movimientos.</td></tr>}</tbody></table></div>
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
      <button type="button" className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#d9d0bd] bg-white px-3 text-xs font-semibold text-sage transition-colors hover:border-sage hover:bg-[#f8f9fa] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage disabled:opacity-60" onClick={() => setEditingMinimum((open) => !open)} aria-expanded={editingMinimum}>
        {editingMinimum ? <><X className="size-3.5" aria-hidden="true" /> Cancelar</> : <><Pencil className="size-3.5" aria-hidden="true" /> Modificar mínimo</>}
      </button>
      {editingMinimum && <form className="flex flex-wrap items-end gap-2 rounded-lg border border-stone-200 bg-white p-2" action={minimumAction} ref={minimumForm.formRef} onSubmit={minimumForm.preserveBeforeSubmit}>
        <input type="hidden" name="productoId" value={product.id} />
        <label className="grid min-w-0 flex-1 gap-1 text-[11px] font-semibold text-muted">Nuevo stock mínimo<input className="h-9 w-24 rounded-md border border-stone-300 px-2 text-sm text-ink outline-none focus:border-sage focus:ring-2 focus:ring-sage/20" type="number" name="stockMinimo" min="0" max="99999999" step="1" defaultValue={product.stockMinimo} required /></label>
        <button className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-sage px-3 text-xs font-semibold text-white transition-colors hover:bg-sage-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage disabled:opacity-60" type="submit" disabled={minimumPending}>{minimumPending ? "Guardando…" : <><Check className="size-3.5" aria-hidden="true" /> Guardar</>}</button>
      </form>}
      <ToastMessage state={minimumState} />
    </div>
  );
}
