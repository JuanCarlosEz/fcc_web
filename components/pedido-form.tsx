"use client";

import Link from "next/link";
import { Armchair } from "lucide-react";
import { useActionState, useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { createPedidoAction, type PedidoFormState } from "@/app/pedidos/actions";
import { createPedidoImageSignature } from "@/app/pedidos/image-actions";
import { ToastMessage, ToastRedirect } from "@/components/toast-provider";
import { usePreserveFormOnError } from "@/components/use-preserve-form-on-error";
import { clientDocumentLabel } from "@/lib/client-document";
import { SuccessMorphButton } from "@/components/success-morph-button";

type Client = { id: string; nombreRazonSocial: string; tipoDocumento: string; numeroDocumento: string };
type FurnitureDraft = { key: number; nombre: string; especificaciones: string; precio: string; file: File | null; preview: string; imagenUrl: string; imagenId: string };
const initialState: PedidoFormState = { status: "idle", message: "" };
const money = (value: number) => (Number.isFinite(value) ? value : 0).toLocaleString("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const field = "grid min-w-0 content-start gap-1.5 text-xs font-semibold text-stone-600";
const control = "min-h-11 w-full min-w-0 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-normal text-ink outline-none transition focus:border-sage focus:ring-2 focus:ring-sage/20";
const validControl = "!border-emerald-500 focus:!border-emerald-600 focus:!ring-emerald-500/20";
const feedbackClass = "min-h-4 text-xs font-normal leading-4";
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
    if (!file.type.startsWith("image/")) { updateFurniture(key, { file: null }); setUploadMessage("Selecciona un archivo de imagen para cada boceto."); return; }
    if (file.size > 10 * 1024 * 1024) { setUploadMessage("Cada imagen puede pesar hasta 10 MB."); return; }
    const preview = URL.createObjectURL(file);
    previewUrls.current.push(preview);
    updateFurniture(key, { file, preview });
    setUploadMessage("Las imágenes se subirán a Cloudinary al guardar el pedido y su adelanto.");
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
    <section className="min-h-0 flex-1 overflow-y-auto rounded-2xl border border-stone-200 bg-ivory shadow-sm">
      <header className="sticky top-0 z-10 border-b border-stone-200 bg-ivory/95 px-5 py-4 backdrop-blur sm:px-6"><h2 className="m-0 text-lg font-semibold text-ink">Datos del pedido a medida</h2><p className="mb-0 mt-1 text-sm text-muted">Registra de 1 a 20 muebles. Se calculará un adelanto del 50 % del total.</p></header>
      {clients.length === 0 && <p className="m-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">Registra un cliente antes de crear un pedido.</p>}
      <form action={formAction} className="grid gap-5 p-5 sm:p-6" ref={formRef} onSubmit={submitOrder}>
        <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
          <label className={`${field} md:col-span-2`} htmlFor="pedido-cliente">Cliente
            <select className={`${control} ${touched.cliente && clienteId ? validControl : ""}`} id="pedido-cliente" name="clienteId" value={clienteId} onChange={(event) => setClienteId(event.target.value)} onFocus={() => setTouched((current) => ({ ...current, cliente: true }))} aria-invalid={touched.cliente && !clienteId} required>
              <option value="" disabled>Selecciona un cliente</option>
              {clients.map((client) => <option value={client.id} key={client.id}>{client.nombreRazonSocial} — {clientDocumentLabel(client.tipoDocumento)}: {client.numeroDocumento}</option>)}
            </select>
            <small className={`${feedbackClass} ${touched.cliente ? clienteId ? "text-emerald-700" : "text-amber-700" : "text-transparent"}`} aria-live="polite">{touched.cliente ? clienteId ? "✓ Cliente seleccionado." : "Selecciona un cliente registrado." : " "}</small>
          </label>
          <label className={field} htmlFor="pedido-fecha">Fecha acordada de entrega
            <input className={`${control} ${touched.fecha && validDate ? validControl : ""}`} id="pedido-fecha" name="fechaEntrega" type="date" value={fechaEntrega} onChange={(event) => setFechaEntrega(event.target.value)} onFocus={() => setTouched((current) => ({ ...current, fecha: true }))} aria-invalid={touched.fecha && !validDate} required />
            <small className={`${feedbackClass} ${touched.fecha ? validDate ? "text-emerald-700" : "text-amber-700" : "text-transparent"}`} aria-live="polite">{touched.fecha ? validDate ? "✓ Fecha válida." : "Selecciona una fecha de entrega válida." : " "}</small>
          </label>
          <div className="grid content-center gap-1 rounded-xl bg-sage/5 p-4 text-sm" aria-live="polite"><div className="flex justify-between gap-2 text-stone-600"><span>Total de los muebles</span><strong className="text-ink">S/ {money(total)}</strong></div><div className="flex justify-between gap-2 text-stone-600"><span>Adelanto requerido (50 %)</span><strong className="text-sage">S/ {money(advance)}</strong></div><div className="flex justify-between gap-2 text-stone-600"><span>Saldo pendiente</span><strong className="text-sage">S/ {money(balance)}</strong></div></div>
        </div>

        <section className="grid gap-4" aria-labelledby="pedido-muebles-titulo">
          <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 id="pedido-muebles-titulo" className="m-0 text-base font-semibold text-ink">Muebles del pedido</h3><p className="mb-0 mt-1 text-xs text-muted">Cada mueble tiene sus propias especificaciones, precio y referencia visual.</p></div><button className="min-h-10 rounded-lg border border-sage/40 bg-white px-3 text-sm font-semibold text-sage hover:bg-sage/5 disabled:opacity-50" type="button" onClick={() => { if (muebles.length < 20) setMuebles((current) => [...current, blankFurniture(nextKey.current++)]); }} disabled={muebles.length >= 20}>+ Agregar mueble</button></div>
          {muebles.map((item, index) => {
            const nameValid = item.nombre.trim().length >= 2 && item.nombre.trim().length <= 120;
            const specsValid = item.especificaciones.trim().length >= 2 && item.especificaciones.trim().length <= 5000;
            const priceValid = validMoney(item.precio);
            return <article className="grid min-w-0 gap-4 rounded-xl border border-stone-200 bg-white p-4 sm:p-5" key={item.key}>
              <header className="flex items-center justify-between gap-3 border-b border-stone-100 pb-3"><h4 className="m-0 text-sm font-semibold text-ink">Mueble {index + 1}</h4>{muebles.length > 1 && <button className="rounded-md px-2 py-1 text-xs font-semibold text-red-700 hover:bg-red-50" type="button" onClick={() => setMuebles((current) => current.filter((draft) => draft.key !== item.key))}>Quitar</button>}</header>
              <div className="grid min-w-0 grid-cols-1 items-start gap-4 md:grid-cols-2">
                <label className={field} htmlFor={`pedido-mueble-nombre-${item.key}`}>Tipo o nombre del mueble
                  <input className={`${control} ${nameValid ? validControl : ""}`} id={`pedido-mueble-nombre-${item.key}`} value={item.nombre} minLength={2} maxLength={120} onChange={(event) => updateFurniture(item.key, { nombre: event.target.value })} required aria-invalid={!nameValid} />
                  <small className={`${feedbackClass} ${nameValid ? "text-emerald-700" : "text-amber-700"}`} aria-live="polite">{nameValid ? "✓ Nombre válido." : item.nombre ? "Ingresa al menos 2 caracteres (máximo 120)." : "Ingresa el nombre del mueble."}</small>
                </label>
                <label className={field} htmlFor={`pedido-mueble-precio-${item.key}`}>Precio acordado (S/)
                  <input className={`${control} ${priceValid ? validControl : ""}`} id={`pedido-mueble-precio-${item.key}`} type="number" min="0.01" max="9999999999.99" step="0.01" value={item.precio} onChange={(event) => updateFurniture(item.key, { precio: event.target.value })} required aria-invalid={!priceValid} />
                  <small className={`${feedbackClass} ${priceValid ? "text-emerald-700" : "text-amber-700"}`} aria-live="polite">{priceValid ? "✓ Precio válido." : "Ingresa un importe mayor que cero con hasta 2 decimales."}</small>
                </label>
                <label className={`${field} md:col-span-2`} htmlFor={`pedido-mueble-especificaciones-${item.key}`}>Especificaciones solicitadas
                  <textarea className={`${control} min-h-24 resize-y ${specsValid ? validControl : ""}`} id={`pedido-mueble-especificaciones-${item.key}`} rows={4} minLength={2} maxLength={5000} value={item.especificaciones} onChange={(event) => updateFurniture(item.key, { especificaciones: event.target.value })} required placeholder="Medidas, materiales, distribución, acabado y otros detalles." aria-invalid={!specsValid} />
                  <small className={`${feedbackClass} ${specsValid ? "text-emerald-700" : "text-amber-700"}`} aria-live="polite">{specsValid ? "✓ Especificaciones válidas." : `${item.especificaciones.trim().length}/5000 caracteres; mínimo 2.`}</small>
                </label>
                <label className={`${field} md:col-span-2`} htmlFor={`pedido-mueble-imagen-${item.key}`}>Boceto o imagen de referencia <span className="font-normal text-muted">opcional · máximo 10 MB</span>
                  <input className="w-full rounded-lg border border-stone-300 bg-white p-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-sage/10 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-sage disabled:opacity-60" id={`pedido-mueble-imagen-${item.key}`} type="file" accept="image/*" onChange={(event) => selectImage(item.key, event.target.files?.[0])} disabled={uploading || pending} />
                  {item.preview && <img className="max-h-52 w-full max-w-sm rounded-lg border border-stone-200 bg-stone-50 object-contain" src={item.preview} alt={`Referencia visual de ${item.nombre || `mueble ${index + 1}`}`} />}
                </label>
              </div>
            </article>;
          })}
          <small className="text-xs text-muted">Puedes registrar entre 1 y 20 muebles en un pedido.</small>
        </section>

        {uploadMessage && <p className={`m-0 text-sm ${uploadMessage.includes("Cloudinary al guardar") ? "text-sage" : uploadMessage.startsWith("Guardando") ? "text-muted" : "text-amber-700"}`} role="status" aria-live="polite">{uploadMessage}</p>}
        {onSuccess ? <ToastMessage state={state.status === "error" ? state : { status: "idle", message: "" }} /> : <ToastRedirect state={state} href="/pedidos" />}
        {!onSuccess && state.status === "success" && state.pedidoId && <p className="mt-1 text-sm"><Link className="font-semibold text-sage underline" href={`/pedidos/${state.pedidoId}`}>Ver pedido {state.codigo} y recibo de adelanto</Link></p>}
        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 pt-4">
          {onCancel ? <button className="min-h-10 rounded-lg border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-700 transition hover:bg-stone-50" type="button" onClick={onCancel}>Cancelar</button> : <Link className="px-3 py-2 text-sm font-semibold text-sage hover:underline" href="/pedidos">Cancelar</Link>}
          <SuccessMorphButton
            label="Guardar pedido y adelanto"
            pendingLabel={uploading ? "Guardando imágenes…" : "Guardando pedido…"}
            success={state.status === "success" && Boolean(onSuccess)}
            pending={pending || submitting || serverPending || uploading}
            disabled={!canSubmit}
            onSuccessComplete={() => onSuccess?.(state.message)}
            width={260}
            Icon={Armchair}
          />
        </footer>
      </form>
    </section>
  );
}
