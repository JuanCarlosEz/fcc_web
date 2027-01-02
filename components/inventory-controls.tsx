"use client";

import { useActionState, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Check, ChevronDown, ChevronLeft, ChevronRight, History, Palette, Pencil, Search, X } from "lucide-react";
import { restockInventoryAction, setStockMinimumAction, type InventoryFormState, type StockMinimumState } from "@/app/inventario/actions";
import { useToast } from "@/components/toast-provider";
import { usePreserveFormOnError } from "@/components/use-preserve-form-on-error";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

type Product = { id: string; codigo: string; nombre: string; stock: number; stockMinimo: number; colores: { id: string; nombre: string; stock: number }[] };
type Supplier = { id: string; nombreRazonSocial: string };
type Movement = { id: string; tipo: string; cantidad: number; notas: string | null; fecha: string; ventaId: string | null; producto: { codigo: string; nombre: string }; productoColor: { nombre: string } | null; proveedor: { nombreRazonSocial: string } | null; usuario: { nombre: string; apellidos: string } };
const label = "grid min-w-0 gap-1.5 text-xs font-semibold text-stone-600";
const input = "h-10 w-full min-w-0 rounded-lg border border-stone-300 bg-white px-3 text-sm font-normal text-ink outline-none focus:border-sage focus:ring-2 focus:ring-sage/20";
const movementLabels: Record<string, string> = { VENTA: "Venta", REPOSICION: "Reposición", AJUSTE: "Ajuste de stock" };

const PAGE_SIZE = 10;
const th = "px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[.08em] text-muted";

function Pagination({ page, total, onChange }: { page: number; total: number; onChange: (page: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const button = "grid size-8 place-items-center rounded-lg border border-[#d5dae0] bg-white text-ink hover:bg-[#f3f4f6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage disabled:opacity-40";
  if (!total) return null;
  return (
    <nav className="flex shrink-0 items-center justify-between gap-2 border-t border-line px-4 py-2 text-xs tabular-nums text-muted" aria-label="Paginación">
      <span>{(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} de {total}</span>
      <div className="flex items-center gap-2">
        <button className={button} type="button" onClick={() => onChange(page - 1)} disabled={page <= 1} aria-label="Página anterior"><ChevronLeft className="size-4" aria-hidden="true" /></button>
        <span>{page} / {pages}</span>
        <button className={button} type="button" onClick={() => onChange(page + 1)} disabled={page >= pages} aria-label="Página siguiente"><ChevronRight className="size-4" aria-hidden="true" /></button>
      </div>
    </nav>
  );
}

const shownToasts = new WeakSet<object>();

function OnceToast({ state }: { state: { status: "idle" | "success" | "error"; message: string } }) {
  const pushToast = useToast();
  useEffect(() => {
    if (state.status === "idle" || !state.message || shownToasts.has(state)) return;
    shownToasts.add(state);
    pushToast(state.status, state.message);
  }, [state, pushToast]);
  return null;
}

export function InventoryStockTable({ products, isAdmin }: { products: Product[]; isAdmin: boolean }) {
  const [nameFilter, setNameFilter] = useState("");
  const [colorFilter, setColorFilter] = useState("");
  const [page, setPage] = useState(1);
  const colors = useMemo(() => Array.from(new Set(products.flatMap((product) => product.colores.map((color) => color.nombre)))).sort((a, b) => a.localeCompare(b, "es")), [products]);
  const query = nameFilter.trim().toLocaleLowerCase("es");
  const filtered = products.filter((product) => {
    const matchesName = !query || product.nombre.toLocaleLowerCase("es").includes(query) || product.codigo.toLocaleLowerCase("es").includes(query);
    const matchesColor = !colorFilter || product.colores.some((color) => color.nombre === colorFilter);
    return matchesName && matchesColor;
  });
  const current = Math.min(page, Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)));
  const visible = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const hasFilters = Boolean(query || colorFilter);
  const iconLeft = "pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8b9298]";

  return (
    <section className="grid min-w-0 gap-2" aria-label="Existencias">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center" role="search" aria-label="Filtros de inventario">
        <div className="relative min-w-0 flex-1">
          <label className="sr-only" htmlFor="inventory-search">Buscar producto por nombre o código</label>
          <Search className={iconLeft} strokeWidth={1.75} aria-hidden="true" />
          <Input id="inventory-search" style={{ paddingLeft: "2.25rem" }} type="search" value={nameFilter} onChange={(event) => { setNameFilter(event.target.value); setPage(1); }} placeholder="Buscar por nombre o código…" />
        </div>
        <div className="relative sm:w-56">
          <label className="sr-only" htmlFor="inventory-color">Filtrar por color</label>
          <Palette className={iconLeft} strokeWidth={1.75} aria-hidden="true" />
          <Select id="inventory-color" style={{ paddingLeft: "2.25rem", paddingRight: "2.25rem" }} value={colorFilter} onChange={(event) => { setColorFilter(event.target.value); setPage(1); }} disabled={!colors.length}>
            <option value="">Todos los colores</option>
            {colors.map((color) => <option key={color} value={color}>{color}</option>)}
          </Select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-[#8b9298]" strokeWidth={1.75} aria-hidden="true" />
        </div>
        {hasFilters && <button className="inline-flex h-10 shrink-0 items-center justify-center gap-1 rounded-lg border-0 bg-transparent px-2.5 text-xs font-semibold text-sage hover:bg-sage/10" type="button" onClick={() => { setNameFilter(""); setColorFilter(""); setPage(1); }}><X className="size-3.5" aria-hidden="true" /> Limpiar</button>}
        <span className="shrink-0 px-1 text-xs font-medium tabular-nums text-muted" role="status">{filtered.length} {filtered.length === 1 ? "producto" : "productos"}</span>
      </div>

      {!filtered.length ? (
        <div className="grid place-items-center rounded-card border border-dashed border-line bg-white px-5 py-8 text-center text-sm font-semibold text-ink">
          {products.length ? "No hay productos que coincidan" : "Aún no hay productos en inventario"}
        </div>
      ) : (
        <div className="overflow-hidden rounded-card border border-line bg-white shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left">
              <thead><tr className="border-b border-line bg-[#f8f9fa]"><th className={th} scope="col">Producto</th><th className={th} scope="col">Código</th><th className={th} scope="col">Stock</th><th className={th} scope="col">Por color</th><th className={th} scope="col">Stock Mínimo</th></tr></thead>
              <tbody>
                {visible.map((product) => {
                  const colorsToShow = colorFilter ? product.colores.filter((color) => color.nombre === colorFilter) : product.colores;
                  return (
                    <tr className="border-b border-line/70 text-[13px] text-ink/80 last:border-0 hover:bg-[#f8f9fa]" key={product.id}>
                      <td className="px-4 py-2.5 align-middle">
                        <div className="flex items-center gap-3">
                          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#e6eef2] text-xs font-semibold text-sage" aria-hidden="true">{product.nombre.trim().charAt(0).toUpperCase()}</span>
                          <span className="font-semibold text-ink">{product.nombre}</span>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 align-middle font-mono text-xs text-muted">{product.codigo}</td>
                      <td className="whitespace-nowrap px-4 py-2.5 align-middle"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums ${product.stock <= product.stockMinimo ? "bg-[#f8e8e2] text-mahogany" : "bg-[#e8eed6] text-[#4f5c24]"}`}>{product.stock} uds.</span></td>
                      <td className="px-4 py-2.5 align-middle">
                        {colorsToShow.length ? <ul className="m-0 flex flex-wrap gap-1.5 p-0">{colorsToShow.map((color) => <li className="inline-flex list-none items-center gap-1.5 rounded-md bg-[#f8f9fa] px-2 py-1 text-xs" key={color.id}>{color.nombre}<strong className="tabular-nums text-ink">{color.stock}</strong></li>)}</ul> : <span className="text-xs text-muted">—</span>}
                      </td>
                      <td className="px-4 py-2.5 align-middle">{isAdmin ? <InventoryStockControls product={product} /> : <span className="text-xs tabular-nums">{product.stockMinimo}</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination page={current} total={filtered.length} onChange={setPage} />
        </div>
      )}
    </section>
  );
}

export function InventoryMovementsDialog({ movements }: { movements: Movement[] }) {
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(1);
  const current = Math.min(page, Math.max(1, Math.ceil(movements.length / PAGE_SIZE)));
  const visible = movements.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  return <>
    <button className="inline-flex min-h-10 items-center justify-center gap-2 rounded-[9px] border border-[#d9d0bd] bg-white px-4 text-[13px] font-semibold text-ink shadow-sm hover:border-sage hover:bg-[#f8f9fa] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage" type="button" onClick={() => { setPage(1); setOpen(true); }} aria-haspopup="dialog"><History className="size-4 text-sage" strokeWidth={1.8} aria-hidden="true" /> Historial de movimientos</button>
    {open && <div className="fixed inset-0 z-[1200] grid place-items-center overflow-y-auto bg-black/50 p-3 backdrop-blur-sm sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}>
      <section className="flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-line bg-white shadow-2xl" role="dialog" aria-modal="true" aria-labelledby="inventory-movements-title">
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-4 py-2.5">
          <h2 className="m-0 text-base font-semibold text-ink" id="inventory-movements-title">Historial de movimientos</h2>
          <button className="grid size-8 place-items-center rounded-lg border border-line bg-white text-muted hover:bg-[#f3f4f6]" type="button" onClick={() => setOpen(false)} aria-label="Cerrar historial"><X className="size-4" aria-hidden="true" /></button>
        </header>
        <div className="min-h-0 overflow-auto">
          <table className="w-full min-w-[760px] border-collapse text-left text-[13px]">
            <thead className="sticky top-0"><tr className="border-b border-line bg-[#f8f9fa]"><th className={th}>Fecha</th><th className={th}>Movimiento</th><th className={th}>Producto</th><th className={th}>Cantidad</th><th className={th}>Proveedor / venta</th><th className={th}>Registró</th></tr></thead>
            <tbody>
              {visible.length ? visible.map((movement) => (
                <tr className="border-b border-line/70 last:border-0 hover:bg-[#f8f9fa]" key={movement.id}>
                  <td className="whitespace-nowrap px-4 py-2 text-xs text-muted">{new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeZone: "America/Lima" }).format(new Date(`${movement.fecha.slice(0, 10)}T12:00:00Z`))}</td>
                  <td className="px-4 py-2"><span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${movement.tipo === "VENTA" ? "bg-[#f8e8e2] text-mahogany" : "bg-[#e8eed6] text-[#4f5c24]"}`}>{movementLabels[movement.tipo] ?? movement.tipo}</span></td>
                  <td className="px-4 py-2 font-medium text-ink">{movement.producto.nombre}<small className="block font-mono text-[10px] text-muted">{movement.producto.codigo}{movement.productoColor ? ` · ${movement.productoColor.nombre}` : ""}</small></td>
                  <td className={`px-4 py-2 font-semibold tabular-nums ${movement.cantidad < 0 ? "text-mahogany" : "text-[#4f5c24]"}`}>{movement.cantidad > 0 ? "+" : ""}{movement.cantidad}</td>
                  <td className="px-4 py-2">{movement.proveedor?.nombreRazonSocial ?? (movement.ventaId ? "Venta" : "Ajuste interno")}{movement.notas && <small className="block text-xs text-muted">{movement.notas}</small>}</td>
                  <td className="px-4 py-2">{`${movement.usuario.nombre} ${movement.usuario.apellidos}`.trim()}</td>
                </tr>
              )) : <tr><td colSpan={6} className="p-6 text-center text-sm text-muted">Todavía no se han registrado movimientos.</td></tr>}
            </tbody>
          </table>
        </div>
        <Pagination page={current} total={movements.length} onChange={setPage} />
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
      <OnceToast state={onSuccess && state.status === "success" ? { status: "idle", message: "" } : state} />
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
    <div className="flex items-center gap-1.5">
      {editingMinimum ? (
        <form className="flex items-center gap-1.5" action={minimumAction} ref={minimumForm.formRef} onSubmit={minimumForm.preserveBeforeSubmit}>
          <input type="hidden" name="productoId" value={product.id} />
          <input className="h-8 w-20 rounded-lg border border-[#d5dae0] px-2 text-sm text-ink outline-none focus:border-sage focus:ring-2 focus:ring-sage/20" aria-label={`Nuevo stock mínimo de ${product.nombre}`} type="number" name="stockMinimo" min="0" max="99999999" step="1" defaultValue={product.stockMinimo} required />
          <button className="grid size-8 place-items-center rounded-lg border-0 bg-sage text-white hover:bg-sage-dark disabled:opacity-60" type="submit" disabled={minimumPending} aria-label="Guardar"><Check className="size-4" aria-hidden="true" /></button>
          <button className="grid size-8 place-items-center rounded-lg border border-[#d5dae0] bg-white text-muted" type="button" onClick={() => setEditingMinimum(false)} aria-label="Cancelar"><X className="size-4" aria-hidden="true" /></button>
        </form>
      ) : (
        <>
          <span className="min-w-8 text-xs tabular-nums">{product.stockMinimo}</span>
          <button className="grid size-8 place-items-center rounded-lg border-0 bg-transparent text-muted hover:bg-[#e6eef2] hover:text-sage" type="button" onClick={() => setEditingMinimum(true)} title="Modificar mínimo" aria-label={`Modificar mínimo de ${product.nombre}`}><Pencil className="size-4" aria-hidden="true" /></button>
        </>
      )}
      <OnceToast state={minimumState} />
    </div>
  );
}
