"use client";

import Link from "next/link";
import { Armchair, ImagePlus, Plus, X } from "lucide-react";
import { useActionState, useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { createPedidoAction, type PedidoFormState } from "@/app/pedidos/actions";
import { createPedidoImageSignature } from "@/app/pedidos/image-actions";
import { ToastMessage, ToastRedirect } from "@/components/toast-provider";
import { usePreserveFormOnError } from "@/components/use-preserve-form-on-error";
import { clientDocumentLabel } from "@/lib/client-document";
import { SuccessMorphButton } from "@/components/success-morph-button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type Client = { id: string; nombreRazonSocial: string; tipoDocumento: string; numeroDocumento: string };
type FurnitureDraft = { key: number; nombre: string; especificaciones: string; precio: string; file: File | null; preview: string; imagenUrl: string; imagenId: string };
const initialState: PedidoFormState = { status: "idle", message: "" };
const money = (value: number) => (Number.isFinite(value) ? value : 0).toLocaleString("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const labelClass = "text-[13px] font-semibold leading-5 text-ink/80";
const fieldClass = "grid min-w-0 content-start gap-1.5";
const btnGhost = "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-[#d5dae0] bg-white px-4 text-[13px] font-semibold text-ink no-underline transition-colors hover:bg-[#f3f4f6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage";
const blankFurniture = (key: number): FurnitureDraft => ({ key, nombre: "", especificaciones: "", precio: "", file: null, preview: "", imagenUrl: "", imagenId: "" });
const validMoney = (value: string) => /^\d{1,10}(\.\d{1,2})?$/.test(value) && Number(value) > 0 && Number(value) <= 9999999999.99;
function isValidCalendarDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return parsed.getUTCFullYear() === year && parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day;
}

export function PedidoForm({ clients, onSuccess, onCancel }: { clients: Client[]; onSuccess?: (message: string) => void; onCancel?: () => void }) {
  const [state, formAction, pending] = useActionState(createPedidoAction, initialState);
  const { formRef, preserveBeforeSubmit } = usePreserveFormOnError(state);
  const nextKey = useRef(3);
  const previewUrls = useRef<string[]>([]);
  const [muebles, setMuebles] = useState<FurnitureDraft[]>([blankFurniture(1)]);
  const [clienteId, setClienteId] = useState("");
  const [fechaEntrega, setFechaEntrega] = useState("");
  const [touched, setTouched] = useState({ cliente: false, fecha: false });
  const [uploadMessage, setUploadMessage] = useState("");
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverPending, startTransition] = useTransition();
  const embedded = Boolean(onCancel);

  useEffect(() => () => previewUrls.current.forEach((url) => URL.revokeObjectURL(url)), []);

  const total = muebles.reduce((sum, item) => sum + (validMoney(item.precio) ? Number(item.precio) : 0), 0);
  const advance = Math.round((total / 2 + Number.EPSILON) * 100) / 100;
  const balance = Math.round((total - advance + Number.EPSILON) * 100) / 100;
  const validDate = isValidCalendarDate(fechaEntrega);
  const validItems = muebles.length >= 1 && muebles.every((item) => item.nombre.trim().length >= 2 && item.nombre.trim().length <= 120 && item.especificaciones.trim().length >= 2 && item.especificaciones.trim().length <= 5000 && validMoney(item.precio));
  const canSubmit = Boolean(clienteId) && validDate && validItems && total <= 9999999999.99 && !uploading && !submitting && !pending && !serverPending && clients.length > 0;

  function updateFurniture(key: number, update: Partial<FurnitureDraft>) {
    setMuebles((current) => current.map((item) => item.key === key ? { ...item, ...update } : item));
  }

  function selectImage(key: number, file?: File) {
    if (!file) return;
    if (!file.type.startsWith("image/")) { setUploadMessage("Selecciona un archivo de imagen para cada boceto."); return; }
    if (file.size > 10 * 1024 * 1024) { setUploadMessage("Cada imagen puede pesar hasta 10 MB."); return; }
    const preview = URL.createObjectURL(file);
    previewUrls.current.push(preview);
    updateFurniture(key, { file, preview, imagenUrl: "", imagenId: "" });
    setUploadMessage("Las imágenes se subirán al guardar el pedido y su adelanto.");
  }

  async function uploadReference(file: File) {
    const signed = await createPedidoImageSignature();
    if (!signed.ok) throw new Error(signed.message);
    const body = new FormData();
    body.append("file", file);
    body.append("api_key", signed.apiKey);
    body.append("timestamp", String(signed.timestamp));
    body.append("folder", signed.folder);
    body.append("signature", signed.signature);
    const response = await fetch(`https://api.cloudinary.com/v1_1/${signed.cloudName}/image/upload`, { method: "POST", body });
    const result = await response.json() as { secure_url?: string; public_id?: string; error?: { message?: string } };
    if (!response.ok || !result.secure_url || !result.public_id) throw new Error(result.error?.message ?? "No se pudo subir el boceto.");
    return { url: result.secure_url, id: result.public_id };
  }

  async function submitOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    preserveBeforeSubmit(event);
    if (!canSubmit) {
      setTouched({ cliente: true, fecha: true });
      return;
    }
    setSubmitting(true);
    setUploading(true);
    setUploadMessage("Guardando bocetos y preparando el registro del pedido…");
    try {
      const payload = [...muebles];
      for (let index = 0; index < payload.length; index += 1) {
        const item = payload[index];
        if (!item.file) continue;
        const uploaded = await uploadReference(item.file);
        payload[index] = { ...item, file: null, preview: uploaded.url, imagenUrl: uploaded.url, imagenId: uploaded.id };
        setMuebles((current) => current.map((draft) => draft.key === item.key ? payload[index] : draft));
      }
      const formData = new FormData(event.currentTarget);
      formData.set("muebles", JSON.stringify(payload.map(({ nombre, especificaciones, precio, imagenUrl, imagenId }) => ({ nombre: nombre.trim(), especificaciones: especificaciones.trim(), precio, imagenUrl, imagenId }))));
      startTransition(() => formAction(formData));
    } catch (error) {
      setUploadMessage(error instanceof Error ? error.message : "No se pudieron guardar las imágenes.");
    } finally {
      setUploading(false);
      setSubmitting(false);
    }
  }

  return (
    <section className={embedded ? "" : "overflow-hidden rounded-card border border-line bg-white shadow-card"}>
      {clients.length === 0 && <p className="m-3 rounded-lg border border-mahogany/20 bg-mahogany/5 p-3 text-[13px] text-mahogany">Registra un cliente antes de crear un pedido.</p>}
      <form action={formAction} className={`grid gap-3 ${embedded ? "" : "p-4 sm:p-5"}`} ref={formRef} onSubmit={submitOrder}>
        <div className="grid grid-cols-1 gap-x-3 gap-y-2.5 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <div className={fieldClass}>
            <label className={labelClass} htmlFor="pedido-cliente">Cliente</label>
            <Select id="pedido-cliente" name="clienteId" value={clienteId} data-valid={touched.cliente && Boolean(clienteId)} onChange={(event) => setClienteId(event.target.value)} onBlur={() => setTouched((current) => ({ ...current, cliente: true }))} aria-invalid={touched.cliente && !clienteId} required>
              <option value="" disabled>Selecciona un cliente</option>
              {clients.map((client) => <option value={client.id} key={client.id}>{client.nombreRazonSocial} — {clientDocumentLabel(client.tipoDocumento)}: {client.numeroDocumento}</option>)}
            </Select>
            {touched.cliente && !clienteId && <small className="text-xs text-red-600" role="status">Selecciona un cliente registrado.</small>}
          </div>
          <div className={fieldClass}>
            <label className={labelClass} htmlFor="pedido-fecha">Fecha de entrega</label>
            <Input id="pedido-fecha" name="fechaEntrega" type="date" value={fechaEntrega} data-valid={touched.fecha && validDate} onChange={(event) => setFechaEntrega(event.target.value)} onBlur={() => setTouched((current) => ({ ...current, fecha: true }))} aria-invalid={touched.fecha && !validDate} required />
            {touched.fecha && !validDate && <small className="text-xs text-red-600" role="status">Selecciona una fecha válida.</small>}
          </div>
        </div>

        <div className="rounded-lg border border-line bg-white">
          <div className="flex items-center justify-between gap-2 border-b border-line px-3 py-2">
            <span className="flex items-center gap-2"><span className={labelClass}>Muebles</span><span className="rounded-full bg-[#f3f4f6] px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[#6b7280]">{muebles.length}/20</span></span>
            <button className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#d5dae0] bg-white px-3 text-xs font-semibold text-ink transition-colors hover:bg-[#f3f4f6] disabled:opacity-50" type="button" onClick={() => { if (muebles.length < 20) setMuebles((current) => [...current, blankFurniture(nextKey.current++)]); }} disabled={muebles.length >= 20}><Plus className="size-4 text-sage" strokeWidth={1.75} aria-hidden="true" /> Agregar</button>
          </div>
          <div className="divide-y divide-line">
            {muebles.map((item, index) => {
              const nameValid = item.nombre.trim().length >= 2 && item.nombre.trim().length <= 120;
              const specsValid = item.especificaciones.trim().length >= 2 && item.especificaciones.trim().length <= 5000;
              const priceValid = validMoney(item.precio);
              return (
                <div className="grid gap-3 p-3" key={item.key}>
                  <div className="grid grid-cols-[minmax(0,1fr)_120px_32px] items-end gap-3 sm:grid-cols-[minmax(0,1fr)_150px_32px]">
                    <div className={fieldClass}>
                      <label className={labelClass} htmlFor={`pedido-mueble-nombre-${item.key}`}>Mueble {index + 1}</label>
                      <Input id={`pedido-mueble-nombre-${item.key}`} value={item.nombre} minLength={2} maxLength={120} placeholder="Ej. Ropero de tres puertas" data-valid={nameValid} aria-invalid={Boolean(item.nombre) && !nameValid} onChange={(event) => updateFurniture(item.key, { nombre: event.target.value })} required />
                    </div>
                    <div className={fieldClass}>
                      <label className={labelClass} htmlFor={`pedido-mueble-precio-${item.key}`}>Precio (S/)</label>
                      <Input id={`pedido-mueble-precio-${item.key}`} type="number" min="0.01" max="9999999999.99" step="0.01" placeholder="0.00" value={item.precio} data-valid={priceValid} aria-invalid={Boolean(item.precio) && !priceValid} onChange={(event) => updateFurniture(item.key, { precio: event.target.value })} required />
                    </div>
                    <button className="grid size-9 place-items-center rounded-md border-0 bg-transparent text-[#8b9298] transition-colors hover:bg-mahogany/10 hover:text-mahogany disabled:opacity-40" type="button" onClick={() => setMuebles((current) => current.filter((draft) => draft.key !== item.key))} disabled={muebles.length === 1} aria-label={`Quitar mueble ${index + 1}`} title="Quitar mueble"><X className="size-4" strokeWidth={2} aria-hidden="true" /></button>
                  </div>
                  <div className="grid items-start gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
                    <div className={fieldClass}>
                      <label className={labelClass} htmlFor={`pedido-mueble-especificaciones-${item.key}`}>Especificaciones</label>
                      <Textarea id={`pedido-mueble-especificaciones-${item.key}`} rows={2} minLength={2} maxLength={5000} value={item.especificaciones} placeholder="Medidas, materiales, distribución y acabados" data-valid={specsValid} aria-invalid={Boolean(item.especificaciones) && !specsValid} onChange={(event) => updateFurniture(item.key, { especificaciones: event.target.value })} required />
                    </div>
                    <div className={fieldClass}>
                      <span className={labelClass}>Boceto <span className="text-xs font-normal text-muted">· opcional</span></span>
                      {item.preview ? (
                        <div className="relative size-[4.5rem] overflow-hidden rounded-lg border border-line bg-[#f8f9fa]">
                          <img className="size-full object-cover" src={item.preview} alt={`Referencia visual de ${item.nombre || `mueble ${index + 1}`}`} />
                          <button className="absolute right-1 top-1 grid size-4 place-items-center rounded-full border-0 bg-black/55 text-white hover:bg-red-600" type="button" onClick={() => updateFurniture(item.key, { file: null, preview: "", imagenUrl: "", imagenId: "" })} aria-label="Quitar boceto" disabled={uploading || pending}><X className="size-2.5" strokeWidth={2.5} aria-hidden="true" /></button>
                        </div>
                      ) : (
                        <label className="grid size-[4.5rem] cursor-pointer place-items-center rounded-lg border border-dashed border-[#d5dae0] bg-white text-center text-[11px] font-semibold text-muted transition-colors hover:border-sage hover:text-sage">
                          <span className="grid place-items-center gap-0.5"><ImagePlus className="size-5" strokeWidth={1.5} aria-hidden="true" />Subir</span>
                          <input className="sr-only" type="file" accept="image/*" onChange={(event) => { selectImage(item.key, event.target.files?.[0]); event.target.value = ""; }} disabled={uploading || pending} />
                        </label>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <dl className="m-0 grid grid-cols-3 gap-2" aria-live="polite">
          {([["Total", total, false], ["Adelanto (50 %)", advance, true], ["Saldo", balance, false]] as const).map(([label, value, highlight]) => (
            <div className={`min-w-0 rounded-lg px-3 py-2 ${highlight ? "bg-sage/10" : "bg-[#f8f9fa]"}`} key={label}>
              <dt className="text-[11px] font-semibold uppercase tracking-[.08em] text-muted">{label}</dt>
              <dd className={`m-0 mt-0.5 break-words text-sm font-semibold tabular-nums ${highlight ? "text-sage" : "text-ink"}`}>S/ {money(value)}</dd>
            </div>
          ))}
        </dl>

        {uploadMessage && <p className={`m-0 text-xs ${uploadMessage.startsWith("Guardando") ? "text-muted" : uploadMessage.includes("al guardar") ? "text-green-700" : "text-red-600"}`} role="status" aria-live="polite">{uploadMessage}</p>}
        {onSuccess ? <ToastMessage state={state.status === "error" ? state : { status: "idle", message: "" }} /> : <ToastRedirect state={state} href="/pedidos" />}
        {!onSuccess && state.status === "success" && state.pedidoId && <Link className="text-sm font-semibold text-sage hover:underline" href={`/pedidos/${state.pedidoId}`}>Ver pedido {state.codigo} y recibo de adelanto</Link>}
        <footer className="flex flex-col-reverse justify-end gap-2 border-t border-line pt-3 sm:flex-row sm:items-center">
          {onCancel ? <button className={btnGhost} type="button" onClick={onCancel}>Cancelar</button> : <Link className={btnGhost} href="/pedidos">Cancelar</Link>}
          <SuccessMorphButton
            label="Guardar pedido y adelanto"
            pendingLabel={uploading ? "Guardando imágenes…" : "Guardando pedido…"}
            success={state.status === "success" && Boolean(onSuccess)}
            pending={pending || submitting || serverPending || uploading}
            disabled={!canSubmit}
            onSuccessComplete={() => onSuccess?.(state.message)}
            width={240}
            Icon={Armchair}
          />
        </footer>
      </form>
    </section>
  );
}