"use client";

import Link from "next/link";
import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { createSaleAction, type SaleFormState } from "@/app/ventas/actions";
import { ToastMessage, ToastRedirect } from "@/components/toast-provider";
import { usePreserveFormOnError } from "@/components/use-preserve-form-on-error";
import { clientDocumentLabel } from "@/lib/client-document";

export type SaleClientOption = {
  id: string;
  nombreRazonSocial: string;
  tipoDocumento: string;
  numeroDocumento: string;
};

export type SaleProductOption = {
  id: string;
  codigo: string;
  nombre: string;
  precio: string;
  stock: number;
  colores: { id: string; nombre: string; stock: number }[];
};

type SaleLine = { key: number; productoId: string; productoColorId: string; cantidad: string };

const initialState: SaleFormState = { status: "idle", message: "" };
const taxRate = 18;
const field = "grid min-w-0 gap-1.5 text-xs font-semibold text-stone-600";
const control = "h-11 w-full min-w-0 rounded-lg border border-stone-300 bg-white px-3 text-sm font-normal text-ink outline-none focus:border-sage focus:ring-2 focus:ring-sage/20";

function roundMoney(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function SaleForm({ clients, products, onSuccess, onCancel }: { clients: SaleClientOption[]; products: SaleProductOption[]; onSuccess?: (message: string) => void; onCancel?: () => void }) {
  const [state, formAction, pending] = useActionState(createSaleAction, initialState);
  const { formRef, preserveBeforeSubmit } = usePreserveFormOnError(state);
  const successHandled = useRef(false);
  const [lines, setLines] = useState<SaleLine[]>([{ key: 1, productoId: "", productoColorId: "", cantidad: "1" }]);
  const [discountPercent, setDiscountPercent] = useState("0");
  const [receiptType, setReceiptType] = useState("NOTA_VENTA");
  const [clientId, setClientId] = useState("");
  const selectedClient = clients.find((client) => client.id === clientId);

  useEffect(() => {
    if (state.status !== "success" || !onSuccess || successHandled.current) return;
    successHandled.current = true;
    onSuccess(state.message);
  }, [state, onSuccess]);

  const totals = useMemo(() => {
    const grossTotal = lines.reduce((sum, line) => {
      const product = products.find((item) => item.id === line.productoId);
      return sum + (product ? Number(product.precio) * Math.max(0, Number(line.cantidad) || 0) : 0);
    }, 0);
    const percent = Math.min(100, Math.max(0, Number(discountPercent) || 0));
    const total = roundMoney(grossTotal * (1 - percent / 100));
    const subtotal = roundMoney(total / (1 + taxRate / 100));
    const tax = roundMoney(total - subtotal);
    const discount = roundMoney(grossTotal / (1 + taxRate / 100) - subtotal);
    return { subtotal, discount, tax, total };
  }, [lines, products, discountPercent]);

  const items = lines.filter((line) => line.productoId && Number(line.cantidad) > 0)
    .map((line) => ({ productoId: line.productoId, productoColorId: line.productoColorId || null, cantidad: Number(line.cantidad) }));
  function updateLine(key: number, changes: Partial<SaleLine>) {
    setLines((current) => current.map((line) => line.key === key ? { ...line, ...changes } : line));
  }

  function addLine() {
    setLines((current) => [...current, { key: Math.max(0, ...current.map((line) => line.key)) + 1, productoId: "", productoColorId: "", cantidad: "1" }]);
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-stone-200 bg-ivory shadow-sm">
      <div className="border-b border-stone-200 px-5 py-4 sm:px-6">
        <h2 className="m-0 text-lg font-semibold text-ink">Datos de la venta</h2>
        <p className="mb-0 mt-1 text-sm text-muted">Los precios del catálogo ya incluyen IGV. El total es la suma de los productos; el impuesto se desglosa aquí.</p>
      </div>
      {clients.length === 0 && <p className="m-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">Primero registra un cliente para asociarlo a la venta.</p>}
      {products.length === 0 && <p className="m-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">No hay productos con stock disponible. Ajusta el stock desde la ficha del producto.</p>}

      <form action={formAction} className="grid gap-5 p-5 sm:p-6" ref={formRef} onSubmit={preserveBeforeSubmit}>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className={field}>
            <label htmlFor="venta-cliente">Cliente</label>
            <select className={control} id="venta-cliente" name="clienteId" required value={clientId} onChange={(event) => setClientId(event.target.value)}>
              <option value="" disabled>Selecciona un cliente registrado</option>
              {clients.map((client) => <option key={client.id} value={client.id}>{client.nombreRazonSocial} — {clientDocumentLabel(client.tipoDocumento)}: {client.numeroDocumento}</option>)}
            </select>
          </div>
          <div className={field}>
            <label htmlFor="venta-comprobante">Comprobante</label>
            <select className={control} id="venta-comprobante" name="tipoComprobante" value={receiptType} onChange={(event) => setReceiptType(event.target.value)}>
              <option value="NOTA_VENTA">Nota de venta</option>
              <option value="BOLETA">Boleta</option>
              <option value="FACTURA">Factura</option>
            </select>
            {receiptType === "FACTURA" && selectedClient?.tipoDocumento !== "RUC" && <small className="text-xs font-medium text-red-700">La factura requiere un cliente con RUC de 11 dígitos.</small>}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="m-0 text-sm font-semibold text-ink">Productos</h3><button className="min-h-9 rounded-lg border border-sage/30 bg-white px-3 text-xs font-semibold text-sage transition hover:bg-sage/5" type="button" onClick={addLine}>+ Agregar producto</button></div>
        <input type="hidden" name="items" value={JSON.stringify(items)} />
        <div className="grid gap-3">
          {lines.map((line) => {
            const product = products.find((item) => item.id === line.productoId);
            const color = product?.colores.find((item) => item.id === line.productoColorId);
            const quantity = Math.max(0, Number(line.cantidad) || 0);
            const lineTotal = product ? Number(product.precio) * quantity : 0;
            const availableStock = color?.stock ?? product?.stock ?? 999;
            return (
              <div className="grid grid-cols-1 items-end gap-3 rounded-xl border border-stone-200 bg-white p-3 sm:grid-cols-2 xl:grid-cols-[minmax(180px,1fr)_minmax(140px,.7fr)_100px_auto_auto]" key={line.key}>
                <div className={`${field} sm:col-span-2 xl:col-span-1`}>
                  <label htmlFor={`producto-${line.key}`}>Producto</label>
                  <select className={control} id={`producto-${line.key}`} required value={line.productoId} onChange={(event) => updateLine(line.key, { productoId: event.target.value, productoColorId: "" })}>
                    <option value="">Selecciona un producto</option>
                    {products.map((item) => <option key={item.id} value={item.id} disabled={item.stock < 1}>{item.nombre} ({item.codigo}) — S/ {item.precio} · Stock: {item.stock}</option>)}
                  </select>
                  {product && <small className="text-[11px] font-normal text-muted">Disponible: {color ? `${color.stock} unidades en ${color.nombre}` : `${product.stock} unidades`} · Precio unitario: S/ {product.precio}</small>}
                </div>
                {product && product.colores.length > 0 && <div className={field}><label htmlFor={`color-${line.key}`}>Color</label><select className={control} id={`color-${line.key}`} required value={line.productoColorId} onChange={(event) => updateLine(line.key, { productoColorId: event.target.value })}><option value="">Selecciona un color</option>{product.colores.map((colorOption) => <option key={colorOption.id} value={colorOption.id} disabled={colorOption.stock < 1}>{colorOption.nombre} · Stock: {colorOption.stock}</option>)}</select></div>}
                <div className={field}>
                  <label htmlFor={`cantidad-${line.key}`}>Cantidad</label>
                  <input className={control} id={`cantidad-${line.key}`} type="number" min="1" max={availableStock} step="1" required value={line.cantidad} onChange={(event) => updateLine(line.key, { cantidad: event.target.value })} />
                </div>
                <div className="grid min-h-11 content-center gap-1 text-sm"><span className="text-xs text-muted">Importe</span><strong className="text-ink">S/ {roundMoney(lineTotal).toFixed(2)}</strong></div>
                <button className="min-h-10 rounded-lg border border-red-200 bg-white px-3 text-xs font-semibold text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50" type="button" onClick={() => setLines((current) => current.length > 1 ? current.filter((item) => item.key !== line.key) : [{ ...line, productoId: "", productoColorId: "", cantidad: "1" }])} disabled={lines.length === 1} aria-label="Quitar producto">Quitar</button>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 items-start gap-5 border-t border-stone-200 pt-5 md:grid-cols-[minmax(180px,1fr)_minmax(260px,1fr)]">
          <div className={field}>
            <label htmlFor="venta-descuento">Descuento (%)</label>
            <input className={control} id="venta-descuento" name="descuentoPorcentaje" type="number" min="0" max="100" step="0.01" value={discountPercent} onChange={(event) => setDiscountPercent(event.target.value)} />
          </div>
          <dl className="grid gap-2 rounded-xl border border-stone-200 bg-white p-4 text-sm">
            <div className="flex justify-between gap-3 text-stone-600"><dt>Subtotal</dt><dd className="m-0 font-semibold text-ink">S/ {totals.subtotal.toFixed(2)}</dd></div>
            <div className="flex justify-between gap-3 text-stone-600"><dt>Descuento</dt><dd className="m-0 font-semibold text-ink">− S/ {totals.discount.toFixed(2)}</dd></div>
            <div className="flex justify-between gap-3 text-stone-600"><dt>IGV ({taxRate}%)</dt><dd className="m-0 font-semibold text-ink">S/ {totals.tax.toFixed(2)}</dd></div>
            <div className="flex justify-between gap-3 border-t-2 border-sage pt-3 text-base font-bold text-sage"><dt>Total</dt><dd className="m-0">S/ {totals.total.toFixed(2)}</dd></div>
          </dl>
        </div>

        {onSuccess ? <ToastMessage state={state.status === "error" ? state : { status: "idle", message: "" }} /> : <ToastRedirect state={state} href="/ventas" />}
        {!onSuccess && state.status === "success" && state.ventaId && <Link className="text-sm font-semibold text-sage underline" href={`/ventas/${state.ventaId}`}>Ver comprobante {state.codigo}</Link>}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 pt-4">
          {onCancel ? <button className="rounded-lg px-3 py-2 text-sm font-semibold text-muted hover:bg-stone-100" type="button" onClick={onCancel}>Cancelar</button> : <Link className="px-3 py-2 text-sm font-semibold text-sage hover:underline" href="/ventas">Volver a ventas</Link>}
          <button className="inline-flex min-h-11 items-center justify-center rounded-lg bg-sage px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-walnut focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60" type="submit" disabled={pending || clients.length === 0 || products.length === 0 || state.status === "success"}>
            {pending ? "Validando stock y registrando…" : "Confirmar y registrar venta"}
          </button>
        </div>
      </form>
    </section>
  );
}
