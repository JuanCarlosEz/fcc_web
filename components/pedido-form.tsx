"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { createPedidoAction, type PedidoFormState } from "@/app/pedidos/actions";
import { ToastMessage, ToastRedirect } from "@/components/toast-provider";
import { createPedidoImageSignature } from "@/app/pedidos/image-actions";
import { usePreserveFormOnError } from "@/components/use-preserve-form-on-error";
import { clientDocumentLabel } from "@/lib/client-document";

type Client = { id: string; nombreRazonSocial: string; tipoDocumento: string; numeroDocumento: string };
const initialState: PedidoFormState = { status: "idle", message: "" };
const currency = (value: string) => Number(value || 0).toLocaleString("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const field = "grid min-w-0 gap-1.5 text-xs font-semibold text-stone-600";
const control = "min-h-11 w-full min-w-0 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-normal text-ink outline-none focus:border-sage focus:ring-2 focus:ring-sage/20";

export function PedidoForm({ clients, onSuccess, onCancel }: { clients: Client[]; onSuccess?: (message: string) => void; onCancel?: () => void }) {
  const [state, formAction, pending] = useActionState(createPedidoAction, initialState);
  const { formRef, preserveBeforeSubmit } = usePreserveFormOnError(state);
  const successHandled = useRef(false);
  const [price, setPrice] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [imagePublicId, setImagePublicId] = useState("");
  const [uploadMessage, setUploadMessage] = useState("");
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (state.status !== "success" || !onSuccess || successHandled.current) return;
    successHandled.current = true;
    onSuccess(state.message);
  }, [state, onSuccess]);

  async function uploadReference(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("image/")) { setUploadMessage("Selecciona un archivo de imagen."); return; }
    if (file.size > 10 * 1024 * 1024) { setUploadMessage("La imagen no puede superar 10 MB."); return; }
    setUploading(true);
    setUploadMessage("Subiendo imagen…");
    try {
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
      if (!response.ok || !result.secure_url || !result.public_id) throw new Error(result.error?.message ?? "No se pudo subir la imagen.");
      setImageUrl(result.secure_url);
      setImagePublicId(result.public_id);
      setUploadMessage("Imagen de referencia cargada.");
    } catch (error) {
      setUploadMessage(error instanceof Error ? error.message : "No se pudo subir la imagen.");
    } finally { setUploading(false); }
  }

  const advance = Math.round((Number(price || 0) / 2 + Number.EPSILON) * 100) / 100;
  const balance = Math.round((Number(price || 0) - advance + Number.EPSILON) * 100) / 100;

  return (
    <section className="overflow-hidden rounded-2xl border border-stone-200 bg-ivory shadow-sm">
      <header className="border-b border-stone-200 px-5 py-4 sm:px-6"><h2 className="m-0 text-lg font-semibold text-ink">Datos del pedido a medida</h2><p className="mb-0 mt-1 text-sm text-muted">El sistema registra automáticamente el adelanto del 50 % del precio acordado.</p></header>
      {clients.length === 0 && <p className="m-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">Registra un cliente antes de crear un pedido.</p>}
      <form action={formAction} className="p-5 sm:p-6" ref={formRef} onSubmit={preserveBeforeSubmit}>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className={`${field} md:col-span-2`}>
            <label htmlFor="pedido-cliente">Cliente</label>
            <select className={control} id="pedido-cliente" name="clienteId" required defaultValue="">
              <option value="" disabled>Selecciona un cliente</option>
              {clients.map((client) => <option value={client.id} key={client.id}>{client.nombreRazonSocial} — {clientDocumentLabel(client.tipoDocumento)}: {client.numeroDocumento}</option>)}
            </select>
          </div>
          <div className={field}>
            <label htmlFor="pedido-mueble">Tipo de mueble</label>
            <input className={control} id="pedido-mueble" name="tipoMueble" required minLength={2} maxLength={120} placeholder="Ej. Ropero de 3 puertas" />
          </div>
          <div className={field}>
            <label htmlFor="pedido-fecha">Fecha acordada de entrega</label>
            <input className={control} id="pedido-fecha" name="fechaEntrega" type="date" required />
          </div>
          <div className={`${field} md:col-span-2`}>
            <label htmlFor="pedido-especificaciones">Especificaciones solicitadas</label>
            <textarea className={`${control} min-h-28 resize-y`} id="pedido-especificaciones" name="especificaciones" rows={5} minLength={2} maxLength={5000} required placeholder="Medidas, materiales, distribución, acabado y otros detalles acordados." />
          </div>
          <div className={`${field} md:col-span-2`}>
            <label htmlFor="pedido-imagen">Bosquejo o imagen referencial <span className="font-normal text-muted">opcional · Cloudinary · máximo 10 MB</span></label>
            <input className="w-full rounded-lg border border-stone-300 bg-white p-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-sage/10 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-sage disabled:opacity-60" id="pedido-imagen" type="file" accept="image/*" onChange={(event) => uploadReference(event.target.files?.[0])} disabled={uploading} />
            <input type="hidden" name="imagenReferenciaUrl" value={imageUrl} />
            <input type="hidden" name="imagenReferenciaId" value={imagePublicId} />
            {uploadMessage && <small className="text-xs text-muted" role="status">{uploadMessage}</small>}
            {imageUrl && <img className="max-h-56 w-full max-w-sm rounded-lg border border-stone-200 object-contain" src={imageUrl} alt="Vista previa de referencia para el pedido" />}
          </div>
          <div className={field}>
            <label htmlFor="pedido-precio">Precio total acordado (S/)</label>
            <input className={control} id="pedido-precio" name="precioAcordado" type="number" min="0.01" max="9999999999.99" step="0.01" value={price} onChange={(event) => setPrice(event.target.value)} required />
          </div>
          <div className="grid content-center gap-2 rounded-xl bg-sage/5 p-4 text-sm" aria-live="polite">
            <div className="flex justify-between gap-2 text-stone-600"><span>Adelanto requerido (50 %)</span><strong className="text-sage">S/ {currency(advance.toFixed(2))}</strong></div>
            <div className="flex justify-between gap-2 text-stone-600"><span>Saldo pendiente</span><strong className="text-sage">S/ {currency(balance.toFixed(2))}</strong></div>
          </div>
        </div>
        {onSuccess ? <ToastMessage state={state.status === "error" ? state : { status: "idle", message: "" }} /> : <ToastRedirect state={state} href="/pedidos" />}
        {!onSuccess && state.status === "success" && state.pedidoId && <p className="mt-4 text-sm"><Link className="font-semibold text-sage underline" href={`/pedidos/${state.pedidoId}`}>Ver pedido {state.codigo} y recibo de adelanto</Link></p>}
        <footer className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 pt-4">
          {onCancel ? <button className="min-h-10 rounded-lg border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-700 transition hover:bg-stone-50" type="button" onClick={onCancel}>Cancelar</button> : <Link className="px-3 py-2 text-sm font-semibold text-sage hover:underline" href="/pedidos">Cancelar</Link>}
          <button className="min-h-11 rounded-lg bg-sage px-5 text-sm font-semibold text-white transition hover:bg-walnut disabled:cursor-wait disabled:opacity-60" type="submit" disabled={pending || uploading || clients.length === 0 || state.status === "success"}>{pending ? "Guardando pedido…" : "Guardar pedido y adelanto"}</button>
        </footer>
      </form>
    </section>
  );
}
