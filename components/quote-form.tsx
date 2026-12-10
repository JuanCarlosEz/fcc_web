"use client";

import Link from "next/link";
import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { createCotizacionAction, type QuoteFormState } from "@/app/cotizaciones/actions";
import { ToastMessage, ToastRedirect } from "@/components/toast-provider";
import { usePreserveFormOnError } from "@/components/use-preserve-form-on-error";
import { clientDocumentLabel } from "@/lib/client-document";

export type QuoteClientOption = { id: string; nombreRazonSocial: string; tipoDocumento: string; numeroDocumento: string };
export type QuoteProductOption = { id: string; codigo: string; nombre: string; precio: string; stock: number; colores: { id: string; nombre: string; stock: number }[] };
type Line = { key: number; productoId: string; productoColorId: string; cantidad: string; precioUnitario: string };
const initialState: QuoteFormState = { status: "idle", message: "" };
const currency = (amount: number) => amount.toLocaleString("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const labelClass = "grid min-w-0 gap-1.5 text-xs font-semibold text-stone-600";
const controlClass = "min-h-10 w-full min-w-0 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-ink outline-none transition focus:border-sage focus:ring-2 focus:ring-sage/20";

export function QuoteForm({ clients, products, today, onSuccess, onCancel }: { clients: QuoteClientOption[]; products: QuoteProductOption[]; today: string; onSuccess?: (message: string) => void; onCancel?: () => void }) {
  const [state, formAction, pending] = useActionState(createCotizacionAction, initialState);
  const { formRef, preserveBeforeSubmit } = usePreserveFormOnError(state);
  const successHandled = useRef(false);
  const [type, setType] = useState("TIENDA");
  const [lines, setLines] = useState<Line[]>([{ key: 1, productoId: "", productoColorId: "", cantidad: "1", precioUnitario: "" }]);
  const [customPrice, setCustomPrice] = useState("");
  const quoteItems = lines.filter((line) => line.productoId).map((line) => ({ productoId: line.productoId, productoColorId: line.productoColorId || null, cantidad: Number(line.cantidad), precioUnitario: line.precioUnitario }));
  const storeTotal = Math.round((lines.reduce((sum, line) => sum + Number(line.precioUnitario || 0) * Math.max(0, Number(line.cantidad) || 0), 0) + Number.EPSILON) * 100) / 100;
  const storeSubtotal = Math.round((storeTotal / 1.18 + Number.EPSILON) * 100) / 100;
  const storeTax = Math.round((storeTotal - storeSubtotal + Number.EPSILON) * 100) / 100;
  const customTotal = Number(customPrice || 0);
  const customSubtotal = Math.round((customTotal / 1.18 + Number.EPSILON) * 100) / 100;
  const customTax = Math.round((customTotal - customSubtotal + Number.EPSILON) * 100) / 100;
  const quoteSummary = useMemo(() => type === "TIENDA"
    ? { subtotal: storeSubtotal, tax: storeTax, total: storeTotal }
    : { subtotal: customSubtotal, tax: customTax, total: customTotal },
  [type, storeSubtotal, storeTax, storeTotal, customSubtotal, customTax, customTotal]);

  useEffect(() => {
    if (state.status !== "success" || !onSuccess || successHandled.current) return;
    successHandled.current = true;
    onSuccess(state.message);
  }, [state, onSuccess]);

  function updateLine(key: number, changes: Partial<Line>) { setLines((current) => current.map((line) => line.key === key ? { ...line, ...changes } : line)); }
  function addLine() { setLines((current) => [...current, { key: Math.max(0, ...current.map((item) => item.key)) + 1, productoId: "", productoColorId: "", cantidad: "1", precioUnitario: "" }]); }

  return (
    <section className="overflow-hidden rounded-2xl border border-stone-200 bg-ivory shadow-sm">
      <header className="border-b border-stone-200 px-5 py-4 sm:px-6"><h2 className="m-0 text-lg font-semibold text-ink">Datos de la cotización</h2><p className="mb-0 mt-1 text-sm text-muted">Elige el tipo de atención para mostrar los datos que necesitamos.</p></header>
      {clients.length === 0 && <p className="m-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Primero registra un cliente para asociarlo a la cotización.</p>}
      <form action={formAction} className="grid gap-5 p-5 sm:p-6" ref={formRef} onSubmit={preserveBeforeSubmit}>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <label className={labelClass}>Cliente<select className={controlClass} name="clienteId" required defaultValue=""><option value="" disabled>Selecciona un cliente</option>{clients.map((client) => <option key={client.id} value={client.id}>{client.nombreRazonSocial} — {clientDocumentLabel(client.tipoDocumento)}: {client.numeroDocumento}</option>)}</select></label>
          <label className={labelClass}>Tipo de cotización<select className={controlClass} name="tipo" value={type} onChange={(event) => setType(event.target.value)}><option value="TIENDA">Mueble disponible en tienda</option><option value="PEDIDO">Pedido de mueble a medida</option></select></label>
        </div>
        <div className="rounded-xl border border-sage/15 bg-sage/5 px-4 py-3 text-sm text-stone-700" role="status">¿El mueble está en la tienda o es un pedido a medida? <strong className="ml-1 text-sage">{type === "TIENDA" ? "Está en tienda" : "Es un pedido a medida"}</strong></div>

        {type === "TIENDA" ? <>
          <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="m-0 text-sm font-semibold text-ink">Productos y precios</h3><button type="button" className="inline-flex min-h-9 items-center justify-center rounded-lg border border-sage/30 bg-white px-3 text-xs font-semibold text-sage transition hover:bg-sage/5" onClick={addLine}>+ Agregar producto</button></div>
          <input type="hidden" name="items" value={JSON.stringify(quoteItems)} />
          <div className="grid gap-3">{lines.map((line) => {
            const product = products.find((item) => item.id === line.productoId);
            const color = product?.colores.find((item) => item.id === line.productoColorId);
            const max = color?.stock ?? product?.stock ?? 999;
            return <div className="grid grid-cols-1 items-end gap-3 rounded-xl border border-stone-200 bg-white p-3 sm:grid-cols-2 xl:grid-cols-[minmax(180px,1.4fr)_minmax(130px,.9fr)_85px_minmax(130px,.9fr)_auto]" key={line.key}>
              <label className={`${labelClass} sm:col-span-2 xl:col-span-1`}>Producto<select className={controlClass} required value={line.productoId} onChange={(event) => { const selected = products.find((item) => item.id === event.target.value); updateLine(line.key, { productoId: event.target.value, productoColorId: "", precioUnitario: selected?.precio ?? "" }); }}><option value="">Selecciona un producto</option>{products.map((item) => <option value={item.id} key={item.id} disabled={item.stock < 1}>{item.nombre} ({item.codigo}) · stock {item.stock}</option>)}</select></label>
              {product?.colores.length ? <label className={labelClass}>Color<select className={controlClass} required value={line.productoColorId} onChange={(event) => updateLine(line.key, { productoColorId: event.target.value })}><option value="">Selecciona color</option>{product.colores.map((item) => <option key={item.id} value={item.id} disabled={item.stock < 1}>{item.nombre} · {item.stock} disp.</option>)}</select></label> : <span className="self-center text-xs text-muted">{product ? "Sin variante de color" : ""}</span>}
              <label className={labelClass}>Cantidad<input className={controlClass} type="number" min="1" max={max} step="1" required value={line.cantidad} onChange={(event) => updateLine(line.key, { cantidad: event.target.value })} /></label>
              <label className={labelClass}>Precio unitario (S/)<input className={controlClass} type="number" min="0.01" max="9999999999.99" step="0.01" required value={line.precioUnitario} onChange={(event) => updateLine(line.key, { precioUnitario: event.target.value })} /></label>
              <button type="button" className="min-h-10 rounded-lg border border-red-200 bg-white px-3 text-xs font-semibold text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50" onClick={() => setLines((current) => current.length > 1 ? current.filter((item) => item.key !== line.key) : [{ ...line, productoId: "", productoColorId: "", precioUnitario: "" }])} disabled={lines.length === 1}>Quitar</button>
            </div>;
          })}</div>
        </> : <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <label className={labelClass}>Tipo de mueble<input className={controlClass} name="tipoMueble" required minLength={2} maxLength={120} placeholder="Ej. Ropero de tres puertas" /></label>
          <label className={labelClass}>Fecha acordada de entrega<input className={controlClass} name="fechaEntrega" type="date" min={today} required /></label>
          <label className={`${labelClass} md:col-span-2`}>Especificaciones solicitadas<textarea className={`${controlClass} min-h-24 resize-y`} name="especificaciones" minLength={2} maxLength={5000} rows={4} required placeholder="Medidas, materiales, distribución y acabados acordados" /></label>
          <label className={labelClass}>Precio total acordado (S/)<input className={controlClass} name="precioAcordado" type="number" min="0.01" max="9999999999.99" step="0.01" value={customPrice} onChange={(event) => setCustomPrice(event.target.value)} required /><small className="font-normal text-muted">Este precio incluye IGV y se usará al convertirla en pedido.</small></label>
        </div>}

        <dl className="ml-auto w-full max-w-sm divide-y divide-stone-100 rounded-xl border border-stone-200 bg-white px-4 py-2 text-sm"><div className="flex justify-between gap-4 py-2 text-stone-600"><dt>Subtotal</dt><dd className="m-0">S/ {currency(quoteSummary.subtotal)}</dd></div><div className="flex justify-between gap-4 py-2 text-stone-600"><dt>IGV (18 %)</dt><dd className="m-0">S/ {currency(quoteSummary.tax)}</dd></div><div className="flex justify-between gap-4 border-t-2 border-sage py-3 font-bold text-sage"><dt>Total cotizado</dt><dd className="m-0">S/ {currency(quoteSummary.total)}</dd></div></dl>
        {onSuccess ? <ToastMessage state={state.status === "error" ? state : { status: "idle", message: "" }} /> : <ToastRedirect state={state} href="/cotizaciones" />}
        {!onSuccess && state.status === "success" && state.cotizacionId && <p className="m-0 text-sm"><Link className="font-semibold text-sage underline" href={`/cotizaciones/${state.cotizacionId}`}>Abrir cotización {state.codigo}</Link></p>}
        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 pt-4">{onCancel ? <button className="rounded-lg px-3 py-2 text-sm font-semibold text-muted hover:bg-stone-100" type="button" onClick={onCancel}>Cancelar</button> : <Link className="px-3 py-2 text-sm font-semibold text-sage hover:underline" href="/cotizaciones">Cancelar</Link>}<button className="inline-flex min-h-11 items-center justify-center rounded-lg bg-sage px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-walnut focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60" type="submit" disabled={pending || clients.length === 0 || (type === "TIENDA" && !products.length) || state.status === "success"}>{pending ? "Guardando cotización…" : "Elaborar cotización"}</button></footer>
      </form>
    </section>
  );
}
