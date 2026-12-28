"use client";

import Link from "next/link";
import { useActionState, useMemo, useState } from "react";
import { Plus, ShoppingCart, X } from "lucide-react";
import { createSaleAction, type SaleFormState } from "@/app/ventas/actions";
import { ToastMessage, ToastRedirect } from "@/components/toast-provider";
import { usePreserveFormOnError } from "@/components/use-preserve-form-on-error";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { clientDocumentLabel } from "@/lib/client-document";
import { SuccessMorphButton } from "@/components/success-morph-button";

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
const labelClass = "text-[13px] font-semibold leading-5 text-ink/80";
const fieldClass = "grid min-w-0 content-start gap-1.5";
const btnPrimary = "inline-flex min-h-10 min-w-40 items-center justify-center gap-1.5 rounded-md bg-sage px-4 text-[13px] font-semibold text-white shadow-sm transition-colors hover:bg-sage-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60";
const btnGhost = "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-[#d5dae0] bg-white px-4 text-[13px] font-semibold text-ink no-underline transition-colors hover:bg-[#f3f4f6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage";

function roundMoney(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function SaleForm({ clients, products, onSuccess, onCancel }: { clients: SaleClientOption[]; products: SaleProductOption[]; onSuccess?: (message: string) => void; onCancel?: () => void }) {
  const [state, formAction, pending] = useActionState(createSaleAction, initialState);
  const { formRef, preserveBeforeSubmit } = usePreserveFormOnError(state);
  const [lines, setLines] = useState<SaleLine[]>([{ key: 1, productoId: "", productoColorId: "", cantidad: "1" }]);
  const [discountPercent, setDiscountPercent] = useState("0");
  const [receiptType, setReceiptType] = useState("NOTA_VENTA");
  const [clientId, setClientId] = useState("");
  const selectedClient = clients.find((client) => client.id === clientId);
  const embedded = Boolean(onCancel);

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
    <section className={embedded ? "" : "overflow-hidden rounded-card border border-line bg-white shadow-card"}>
      <form action={formAction} className={`grid gap-3 ${embedded ? "" : "p-4 sm:p-5"}`} ref={formRef} onSubmit={preserveBeforeSubmit}>
        {clients.length === 0 && <p className="m-0 rounded-lg border border-mahogany/20 bg-mahogany/5 p-3 text-[13px] text-mahogany">Primero registra un cliente para asociarlo a la venta.</p>}
        {products.length === 0 && <p className="m-0 rounded-lg border border-[#eadcbf] bg-[#fbf3e4] p-3 text-[13px] text-[#8a6422]">No hay productos con stock disponible. Ajusta el stock desde Inventario.</p>}

        <div className="grid grid-cols-1 gap-x-3 gap-y-2.5 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <div className={fieldClass}>
            <label className={labelClass} htmlFor="venta-cliente">Cliente</label>
            <Select id="venta-cliente" name="clienteId" required value={clientId} onChange={(event) => setClientId(event.target.value)}>
              <option value="" disabled>Selecciona un cliente registrado</option>
              {clients.map((client) => <option key={client.id} value={client.id}>{client.nombreRazonSocial} — {clientDocumentLabel(client.tipoDocumento)}: {client.numeroDocumento}</option>)}
            </Select>
          </div>
          <div className={fieldClass}>
            <label className={labelClass} htmlFor="venta-comprobante">Comprobante</label>
            <Select id="venta-comprobante" name="tipoComprobante" value={receiptType} onChange={(event) => setReceiptType(event.target.value)}>
              <option value="NOTA_VENTA">Nota de venta</option>
              <option value="BOLETA">Boleta</option>
              <option value="FACTURA">Factura</option>
            </Select>
            {receiptType === "FACTURA" && selectedClient?.tipoDocumento !== "RUC" && <small className="text-xs font-medium text-mahogany">La factura requiere un cliente con RUC de 11 dígitos.</small>}
          </div>
        </div>

        <div className="rounded-lg border border-line bg-white">
          <input type="hidden" name="items" value={JSON.stringify(items)} />
          <div className="flex items-center justify-between gap-2 border-b border-line px-3 py-2">
            <span className="flex items-center gap-2"><span className={labelClass}>Productos</span><span className="text-xs text-muted">· los precios ya incluyen IGV</span></span>
            <button type="button" className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#d5dae0] bg-white px-3 text-xs font-semibold text-ink transition-colors hover:bg-[#f3f4f6]" onClick={addLine}><Plus className="size-4 text-sage" strokeWidth={1.75} aria-hidden="true" /> Agregar</button>
          </div>
          <div className="divide-y divide-line">
            {lines.map((line) => {
              const product = products.find((item) => item.id === line.productoId);
              const color = product?.colores.find((item) => item.id === line.productoColorId);
              const quantity = Math.max(0, Number(line.cantidad) || 0);
              const lineTotal = product ? Number(product.precio) * quantity : 0;
              const availableStock = color?.stock ?? product?.stock ?? 999;
              const hasColors = Boolean(product?.colores.length);
              return (
                <div className="grid grid-cols-2 items-end gap-3 p-3 lg:grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_84px_110px_36px]" key={line.key}>
                  <div className={`${fieldClass} col-span-2 lg:col-span-1`}>
                    <label className={labelClass} htmlFor={`producto-${line.key}`}>Producto</label>
                    <Select id={`producto-${line.key}`} required value={line.productoId} onChange={(event) => updateLine(line.key, { productoId: event.target.value, productoColorId: "" })}>
                      <option value="">Selecciona un producto</option>
                      {products.map((item) => <option key={item.id} value={item.id} disabled={item.stock < 1}>{item.nombre} ({item.codigo}) · S/ {item.precio} · stock {item.stock}</option>)}
                    </Select>
                  </div>
                  <div className={`${fieldClass} col-span-2 lg:col-span-1`}>
                    <label className={labelClass} htmlFor={`color-${line.key}`}>Color</label>
                    <Select id={`color-${line.key}`} required={hasColors} disabled={!hasColors} value={line.productoColorId} onChange={(event) => updateLine(line.key, { productoColorId: event.target.value })}>
                      <option value="">{product && !hasColors ? "Sin variantes" : "Selecciona color"}</option>
                      {product?.colores.map((colorOption) => <option key={colorOption.id} value={colorOption.id} disabled={colorOption.stock < 1}>{colorOption.nombre} · {colorOption.stock} disp.</option>)}
                    </Select>
                  </div>
                  <div className={fieldClass}>
                    <label className={labelClass} htmlFor={`cantidad-${line.key}`}>Cantidad</label>
                    <Input id={`cantidad-${line.key}`} type="number" min="1" max={availableStock} step="1" required value={line.cantidad} onChange={(event) => updateLine(line.key, { cantidad: event.target.value })} />
                  </div>
                  <div className={fieldClass}>
                    <span className={labelClass}>Importe</span>
                    <strong className="flex h-10 items-center text-[13px] font-semibold tabular-nums text-ink">S/ {roundMoney(lineTotal).toFixed(2)}</strong>
                  </div>
                  <button type="button" className="col-span-2 grid size-9 place-items-center justify-self-end rounded-md border-0 bg-transparent text-[#8b9298] transition-colors hover:bg-mahogany/10 hover:text-mahogany disabled:opacity-40 lg:col-span-1" onClick={() => setLines((current) => current.filter((item) => item.key !== line.key))} disabled={lines.length === 1} aria-label="Quitar producto" title="Quitar producto"><X className="size-4" strokeWidth={2} aria-hidden="true" /></button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-[150px_minmax(0,1fr)]">
          <div className={fieldClass}>
            <label className={labelClass} htmlFor="venta-descuento">Descuento (%)</label>
            <Input id="venta-descuento" name="descuentoPorcentaje" type="number" min="0" max="100" step="0.01" value={discountPercent} onChange={(event) => setDiscountPercent(event.target.value)} />
          </div>
          <dl className="m-0 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {([["Subtotal", `S/ ${totals.subtotal.toFixed(2)}`], ["Descuento", `− S/ ${totals.discount.toFixed(2)}`], [`IGV (${taxRate} %)`, `S/ ${totals.tax.toFixed(2)}`], ["Total", `S/ ${totals.total.toFixed(2)}`]] as const).map(([label, value]) => (
              <div className={`min-w-0 rounded-lg px-3 py-2 ${label === "Total" ? "bg-sage/10" : "bg-[#f8f9fa]"}`} key={label}>
                <dt className="text-[11px] font-semibold uppercase tracking-[.08em] text-muted">{label}</dt>
                <dd className={`m-0 mt-0.5 break-words text-sm font-semibold tabular-nums ${label === "Total" ? "text-sage" : "text-ink"}`}>{value}</dd>
              </div>
            ))}
          </dl>
        </div>

        {onSuccess ? <ToastMessage state={state.status === "error" ? state : { status: "idle", message: "" }} /> : <ToastRedirect state={state} href="/ventas" />}
        {!onSuccess && state.status === "success" && state.ventaId && <Link className="text-sm font-semibold text-sage hover:underline" href={`/ventas/${state.ventaId}`}>Ver comprobante {state.codigo}</Link>}
        <div className="flex flex-col-reverse justify-end gap-2 border-t border-line pt-3 sm:flex-row">
          {onCancel ? <button className={btnGhost} type="button" onClick={onCancel}>Cancelar</button> : <Link className={btnGhost} href="/ventas">Volver a ventas</Link>}
          <SuccessMorphButton
            label="Registrar venta"
            pendingLabel="Registrando…"
            success={state.status === "success" && Boolean(onSuccess)}
            pending={pending}
            disabled={clients.length === 0 || products.length === 0}
            onSuccessComplete={() => onSuccess?.(state.message)}
            width={190}
            Icon={ShoppingCart}
          />
        </div>
      </form>
    </section>
  );
}
