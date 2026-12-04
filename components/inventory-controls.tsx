"use client";

import { useActionState, useState } from "react";
import { restockInventoryAction, setStockMinimumAction, type InventoryFormState, type StockMinimumState } from "@/app/inventario/actions";
import { ToastMessage } from "@/components/toast-provider";
import { usePreserveFormOnError } from "@/components/use-preserve-form-on-error";

type Product = { id: string; codigo: string; nombre: string; stock: number; stockMinimo: number; colores: { id: string; nombre: string; stock: number }[] };
type Supplier = { id: string; nombreRazonSocial: string };
const label = "grid min-w-0 gap-1.5 text-xs font-semibold text-stone-600";
const input = "h-10 w-full min-w-0 rounded-lg border border-stone-300 bg-white px-3 text-sm font-normal text-ink outline-none focus:border-sage focus:ring-2 focus:ring-sage/20";

export function RestockForm({ products, suppliers, today }: { products: Product[]; suppliers: Supplier[]; today: string }) {
  const [state, formAction, pending] = useActionState(restockInventoryAction, { status: "idle", message: "" } satisfies InventoryFormState);
  const restockForm = usePreserveFormOnError(state);
  const [productId, setProductId] = useState("");
  const product = products.find((item) => item.id === productId);
  return (
    <form className="grid grid-cols-1 items-end gap-4 p-5 sm:grid-cols-2 xl:grid-cols-3" action={formAction} ref={restockForm.formRef} onSubmit={restockForm.preserveBeforeSubmit}>
      <label className={label}>Proveedor<select className={input} name="proveedorId" required defaultValue=""><option value="" disabled>Selecciona proveedor</option>{suppliers.map((item) => <option key={item.id} value={item.id}>{item.nombreRazonSocial}</option>)}</select></label>
      <label className={label}>Producto<select className={input} name="productoId" required value={productId} onChange={(event) => setProductId(event.target.value)}><option value="">Selecciona producto</option>{products.map((item) => <option key={item.id} value={item.id}>{item.nombre} ({item.codigo})</option>)}</select></label>
      {product?.colores.length ? <label className={label}>Color<select className={input} name="productoColorId" required defaultValue=""><option value="" disabled>Selecciona color</option>{product.colores.map((color) => <option key={color.id} value={color.id}>{color.nombre} · Stock: {color.stock}</option>)}</select></label> : <input type="hidden" name="productoColorId" value="" />}
      <label className={label}>Cantidad<input className={input} type="number" name="cantidad" min="1" max="99999999" step="1" required /></label>
      <label className={label}>Fecha de ingreso<input className={input} type="date" name="fecha" defaultValue={today} max={today} required /></label>
      <label className={label}>Notas<input className={input} type="text" name="notas" maxLength={300} placeholder="Opcional: número de guía o detalle" /></label>
      <button className="min-h-10 w-fit rounded-lg bg-sage px-4 text-sm font-semibold text-white transition hover:bg-walnut disabled:opacity-60" type="submit" disabled={!products.length || !suppliers.length || pending}>{pending ? "Registrando…" : "Registrar reposición"}</button>
      {!suppliers.length && <small className="text-xs text-muted">Primero registra un proveedor.</small>}
      <ToastMessage state={state} />
    </form>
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
