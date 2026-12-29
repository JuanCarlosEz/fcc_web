"use client";

import Link from "next/link";
import { FileText, ImagePlus, Plus, Ruler, Store, X } from "lucide-react";
import { useActionState, useEffect, useMemo, useRef, useState, useTransition, type FormEvent } from "react";
import { createCotizacionAction, type QuoteFormState } from "@/app/cotizaciones/actions";
import { createCotizacionImageSignature } from "@/app/cotizaciones/image-actions";
import { ToastMessage, ToastRedirect } from "@/components/toast-provider";
import { usePreserveFormOnError } from "@/components/use-preserve-form-on-error";
import { clientDocumentLabel } from "@/lib/client-document";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { SuccessMorphButton } from "@/components/success-morph-button";

export type QuoteClientOption = { id: string; nombreRazonSocial: string; tipoDocumento: string; numeroDocumento: string };
export type QuoteProductOption = { id: string; codigo: string; nombre: string; precio: string; stock: number; colores: { id: string; nombre: string; stock: number }[] };
type Line = { key: number; productoId: string; productoColorId: string; cantidad: string; precioUnitario: string };
const initialState: QuoteFormState = { status: "idle", message: "" };
const currency = (amount: number) => amount.toLocaleString("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const round = (amount: number) => Math.round((amount + Number.EPSILON) * 100) / 100;
const labelClass = "text-[13px] font-semibold leading-5 text-ink/80";
const fieldClass = "grid min-w-0 content-start gap-1.5";
const btnPrimary = "inline-flex min-h-10 min-w-36 items-center justify-center gap-1.5 rounded-md bg-sage px-4 text-[13px] font-semibold text-white shadow-sm transition-colors hover:bg-sage-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60";
const btnGhost = "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-[#d5dae0] bg-white px-4 text-[13px] font-semibold text-ink no-underline transition-colors hover:bg-[#f3f4f6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage";

export function QuoteForm({ clients, products, today, onSuccess, onCancel }: { clients: QuoteClientOption[]; products: QuoteProductOption[]; today: string; onSuccess?: (message: string) => void; onCancel?: () => void }) {
  const [state, formAction, pending] = useActionState(createCotizacionAction, initialState);
  const { formRef, preserveBeforeSubmit } = usePreserveFormOnError(state);
  const [type, setType] = useState("TIENDA");
  const [lines, setLines] = useState<Line[]>([{ key: 1, productoId: "", productoColorId: "", cantidad: "1", precioUnitario: "" }]);
  const [customPrice, setCustomPrice] = useState("");
  const [referenceFile, setReferenceFile] = useState<File | null>(null);
  const [referencePreview, setReferencePreview] = useState("");
  const [referenceUrl, setReferenceUrl] = useState("");
  const [referenceId, setReferenceId] = useState("");
  const [imageMessage, setImageMessage] = useState("");
  const [uploading, setUploading] = useState(false);
  const previewUrlRef = useRef("");
  const [submitting, startTransition] = useTransition();
  const quoteItems = lines.filter((line) => line.productoId).map((line) => ({ productoId: line.productoId, productoColorId: line.productoColorId || null, cantidad: Number(line.cantidad), precioUnitario: line.precioUnitario }));
  const storeTotal = round(lines.reduce((sum, line) => sum + Number(line.precioUnitario || 0) * Math.max(0, Number(line.cantidad) || 0), 0));
  const total = type === "TIENDA" ? storeTotal : Number(customPrice || 0);
  const quoteSummary = useMemo(() => {
    const subtotal = round(total / 1.18);
    return { subtotal, tax: round(total - subtotal), total };
  }, [total]);
  const embedded = Boolean(onCancel);

  useEffect(() => () => {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
  }, []);

  function updateLine(key: number, changes: Partial<Line>) { setLines((current) => current.map((line) => line.key === key ? { ...line, ...changes } : line)); }
  function addLine() { setLines((current) => [...current, { key: Math.max(0, ...current.map((item) => item.key)) + 1, productoId: "", productoColorId: "", cantidad: "1", precioUnitario: "" }]); }

  function selectReference(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("image/")) { setImageMessage("Selecciona un archivo de imagen válido."); return; }
    if (file.size > 10 * 1024 * 1024) { setImageMessage("La imagen puede pesar hasta 10 MB."); return; }
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    const preview = URL.createObjectURL(file);
    previewUrlRef.current = preview;
    setReferenceFile(file);
    setReferencePreview(preview);
    setReferenceUrl("");
    setReferenceId("");
    setImageMessage("La imagen se cargará al guardar la cotización.");
  }

  function removeReference() {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    previewUrlRef.current = "";
    setReferenceFile(null);
    setReferencePreview("");
    setReferenceUrl("");
    setReferenceId("");
    setImageMessage("");
  }

  async function uploadReference(file: File) {
    const signed = await createCotizacionImageSignature();
    if (!signed.ok) throw new Error(signed.message);
    const body = new FormData();
    body.append("file", file);
    body.append("api_key", signed.apiKey);
    body.append("timestamp", String(signed.timestamp));
    body.append("folder", signed.folder);
    body.append("signature", signed.signature);
    const response = await fetch(`https://api.cloudinary.com/v1_1/${signed.cloudName}/image/upload`, { method: "POST", body });
    const result = await response.json() as { secure_url?: string; public_id?: string; error?: { message?: string } };
    if (!response.ok || !result.secure_url || !result.public_id) throw new Error(result.error?.message ?? "No se pudo cargar la imagen de referencia.");
    return { url: result.secure_url, id: result.public_id };
  }

  function submitQuote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    preserveBeforeSubmit(event);
    if (pending || submitting || uploading) return;
    const formData = new FormData(event.currentTarget);
    void (async () => {
      try {
        if (type === "PEDIDO" && referenceFile && !referenceUrl) {
          setUploading(true);
          setImageMessage("Cargando imagen de referencia…");
          const uploaded = await uploadReference(referenceFile);
          setReferenceUrl(uploaded.url);
          setReferenceId(uploaded.id);
          formData.set("imagenReferenciaUrl", uploaded.url);
          formData.set("imagenReferenciaId", uploaded.id);
          setImageMessage("Imagen lista para guardar con la cotización.");
        } else {
          formData.set("imagenReferenciaUrl", type === "PEDIDO" ? referenceUrl : "");
          formData.set("imagenReferenciaId", type === "PEDIDO" ? referenceId : "");
        }
        startTransition(() => formAction(formData));
      } catch (error) {
        setImageMessage(error instanceof Error ? error.message : "No se pudo cargar la imagen.");
      } finally {
        setUploading(false);
      }
    })();
  }

  return (
    <section className={embedded ? "" : "overflow-hidden rounded-card border border-line bg-white shadow-card"}>
      <form action={formAction} className={`grid gap-3 ${embedded ? "" : "p-4 sm:p-5"}`} ref={formRef} onSubmit={submitQuote}>
        <input type="hidden" name="tipo" value={type} />
        <div className="flex gap-1 border-b border-line" role="group" aria-label="Tipo de cotización">
          {([["TIENDA", "Disponible en tienda", Store], ["PEDIDO", "Pedido a medida", Ruler]] as const).map(([value, label, Icon]) => (
            <button key={value} type="button" aria-pressed={type === value} onClick={() => setType(value)} className={`-mb-px flex min-h-10 items-center gap-1.5 rounded-t-md border-0 border-b-2 border-solid px-3 text-[13px] font-semibold ${type === value ? "border-sage bg-sage/10 text-sage-dark" : "border-transparent bg-transparent text-muted hover:bg-[#f3f4f6]"}`}>
              <Icon className="size-4" strokeWidth={1.75} aria-hidden="true" />{label}
            </button>
          ))}
        </div>
        {clients.length === 0 && <p className="m-0 rounded-lg border border-[#eadcbf] bg-[#fbf3e4] p-3 text-[13px] text-[#8a6422]">Primero registra un cliente para asociarlo a la cotización.</p>}
        <div className={fieldClass}>
          <label className={labelClass} htmlFor="clienteId">Cliente</label>
          <Select id="clienteId" name="clienteId" required defaultValue=""><option value="" disabled>Selecciona un cliente</option>{clients.map((client) => <option key={client.id} value={client.id}>{client.nombreRazonSocial} — {clientDocumentLabel(client.tipoDocumento)}: {client.numeroDocumento}</option>)}</Select>
        </div>

        {type === "TIENDA" ? (
          <div className="rounded-lg border border-line bg-white">
            <input type="hidden" name="items" value={JSON.stringify(quoteItems)} />
            <div className="flex items-center justify-between gap-2 border-b border-line px-3 py-2">
              <span className={labelClass}>Productos y precios</span>
              <button type="button" className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#d5dae0] bg-white px-3 text-xs font-semibold text-ink hover:bg-[#f3f4f6]" onClick={addLine}><Plus className="size-4 text-sage" aria-hidden="true" /> Agregar</button>
            </div>
            <div className="divide-y divide-line">{lines.map((line) => {
              const product = products.find((item) => item.id === line.productoId);
              const color = product?.colores.find((item) => item.id === line.productoColorId);
              const max = color?.stock ?? product?.stock ?? 999;
              return (
                <div className="grid grid-cols-2 items-end gap-3 p-3 lg:grid-cols-[minmax(0,2fr)_minmax(0,1.3fr)_90px_130px_36px]" key={line.key}>
                  <label className={`${fieldClass} ${labelClass} col-span-2 lg:col-span-1`}>Producto<Select required value={line.productoId} onChange={(event) => { const selected = products.find((item) => item.id === event.target.value); updateLine(line.key, { productoId: event.target.value, productoColorId: "", precioUnitario: selected?.precio ?? "" }); }}><option value="">Selecciona un producto</option>{products.map((item) => <option value={item.id} key={item.id} disabled={item.stock < 1}>{item.nombre} ({item.codigo}) · stock {item.stock}</option>)}</Select></label>
                  <label className={`${fieldClass} ${labelClass} col-span-2 lg:col-span-1`}>Color<Select required disabled={!product?.colores.length} value={line.productoColorId} onChange={(event) => updateLine(line.key, { productoColorId: event.target.value })}><option value="">{product && !product.colores.length ? "Sin variantes" : "Selecciona color"}</option>{product?.colores.map((item) => <option key={item.id} value={item.id} disabled={item.stock < 1}>{item.nombre} · {item.stock} disp.</option>)}</Select></label>
                  <label className={`${fieldClass} ${labelClass}`}>Cantidad<Input type="number" min="1" max={max} step="1" required value={line.cantidad} onChange={(event) => updateLine(line.key, { cantidad: event.target.value })} /></label>
                  <label className={`${fieldClass} ${labelClass}`}>Precio (S/)<Input type="number" min="0.01" max="9999999999.99" step="0.01" required value={line.precioUnitario} onChange={(event) => updateLine(line.key, { precioUnitario: event.target.value })} /></label>
                  <button type="button" className="col-span-2 grid size-9 place-items-center justify-self-end rounded-md border-0 bg-transparent text-[#8b9298] hover:bg-red-50 hover:text-red-600 disabled:opacity-40 lg:col-span-1" onClick={() => setLines((current) => current.filter((item) => item.key !== line.key))} disabled={lines.length === 1} aria-label="Quitar producto" title="Quitar producto"><X className="size-4" aria-hidden="true" /></button>
                </div>
              );
            })}</div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-x-3 gap-y-2.5 sm:grid-cols-3">
            <label className={`${fieldClass} ${labelClass}`}>Tipo de mueble<Input name="tipoMueble" required minLength={2} maxLength={120} placeholder="Ej. Ropero de tres puertas" /></label>
            <label className={`${fieldClass} ${labelClass}`}>Fecha de entrega<Input name="fechaEntrega" type="date" min={today} required /></label>
            <label className={`${fieldClass} ${labelClass}`}>Precio con IGV (S/)<Input name="precioAcordado" type="number" min="0.01" max="9999999999.99" step="0.01" value={customPrice} onChange={(event) => setCustomPrice(event.target.value)} required /></label>
            <label className={`${fieldClass} ${labelClass} sm:col-span-3`}>Especificaciones solicitadas<Textarea name="especificaciones" minLength={2} maxLength={5000} rows={3} required placeholder="Medidas, materiales, distribución y acabados" /></label>
            <input type="hidden" name="imagenReferenciaUrl" value={referenceUrl} />
            <input type="hidden" name="imagenReferenciaId" value={referenceId} />
            <div className="grid gap-2 sm:col-span-3">
              <span className={labelClass}>Imagen referencial <span className="font-normal text-muted">· opcional, máximo 10 MB</span></span>
              {referencePreview ? (
                <div className="flex items-center gap-3 rounded-lg border border-line bg-white p-2.5">
                  <img className="size-20 rounded-md object-cover" src={referencePreview} alt="Vista previa de la imagen referencial" />
                  <div className="grid gap-1"><span className="max-w-xs break-all text-xs text-ink">{referenceFile?.name}</span><button className="w-fit text-xs font-semibold text-mahogany hover:underline" type="button" onClick={removeReference} disabled={uploading || pending}>Quitar imagen</button></div>
                </div>
              ) : (
                <label className="flex min-h-12 w-fit cursor-pointer items-center gap-2 rounded-lg border border-dashed border-[#d5dae0] bg-white px-3 text-xs font-semibold text-muted transition-colors hover:border-sage hover:text-sage">
                  <ImagePlus className="size-4" aria-hidden="true" /> Subir imagen referencial
                  <input className="sr-only" type="file" accept="image/*" onChange={(event) => { selectReference(event.target.files?.[0]); event.target.value = ""; }} disabled={uploading || pending} />
                </label>
              )}
              {imageMessage && <small className={`text-xs ${imageMessage.includes("cargará") || imageMessage.includes("lista") ? "text-muted" : imageMessage.includes("Cargando") ? "text-sage" : "text-red-700"}`} role="status" aria-live="polite">{imageMessage}</small>}
            </div>
          </div>
        )}

        <dl className="m-0 grid grid-cols-3 gap-2">
          {[["Subtotal", quoteSummary.subtotal], ["IGV (18 %)", quoteSummary.tax], ["Total", quoteSummary.total]].map(([label, value]) => <div className={`min-w-0 rounded-lg px-3 py-2 ${label === "Total" ? "bg-sage/10" : "bg-[#f8f9fa]"}`} key={label}><dt className="text-[11px] font-semibold uppercase tracking-[.08em] text-muted">{label}</dt><dd className={`m-0 mt-0.5 break-words text-sm font-semibold tabular-nums ${label === "Total" ? "text-sage" : "text-ink"}`}>S/ {currency(Number(value))}</dd></div>)}
        </dl>
        {onSuccess ? <ToastMessage state={state.status === "error" ? state : { status: "idle", message: "" }} /> : <ToastRedirect state={state} href="/cotizaciones" />}
        {!onSuccess && state.status === "success" && state.cotizacionId && <Link className="text-sm font-semibold text-sage hover:underline" href={`/cotizaciones/${state.cotizacionId}`}>Abrir cotización {state.codigo}</Link>}
        <div className="flex flex-col-reverse justify-end gap-2 border-t border-line pt-3 sm:flex-row">
          {onCancel ? <button className={btnGhost} type="button" onClick={onCancel}>Cancelar</button> : <Link className={btnGhost} href="/cotizaciones">Cancelar</Link>}
          <SuccessMorphButton
            label="Elaborar cotización"
            pendingLabel="Guardando…"
            success={state.status === "success" && Boolean(onSuccess)}
            pending={pending || submitting || uploading}
            disabled={clients.length === 0 || (type === "TIENDA" && !products.length)}
            onSuccessComplete={() => onSuccess?.(state.message)}
            width={220}
            Icon={FileText}
          />
        </div>
      </form>
    </section>
  );
}
