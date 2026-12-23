"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import {
  createProductAction,
  updateProductAction,
  type ProductFormState,
} from "@/app/productos/actions";
import { ProductCategoryManager, type ProductCategoryOption } from "@/components/product-category-manager";
import { createProductImageSignature } from "@/app/productos/image-actions";
import { ToastMessage, ToastRedirect } from "@/components/toast-provider";
import { usePreserveFormOnError } from "@/components/use-preserve-form-on-error";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

export type ProductFormValues = {
  id?: string;
  codigo: string;
  nombre: string;
  descripcion: string | null;
  caracteristicas: string | null;
  categoriaId: string;
  alto: string | null;
  ancho: string | null;
  profundidad: string | null;
  precio: string;
  colores: { nombre: string }[];
  imagenUrl: string | null;
  imagenPublicId: string | null;
  imagenesUrl: string[];
  imagenesPublicId: string[];
  stock: number;
};

const initialState: ProductFormState = { status: "idle", message: "" };
const labelClass = "text-[13px] font-semibold leading-5 text-ink/80";
const optionalTag = <span className="text-xs font-normal text-muted"> · opcional</span>;
const btnPrimary = "inline-flex min-h-10 min-w-36 items-center justify-center rounded-[9px] bg-sage px-4 text-[13px] font-semibold text-white shadow-sm transition-colors hover:bg-sage-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60";
const btnGhost = "inline-flex min-h-10 items-center justify-center rounded-[9px] border border-[#d5dae0] bg-white px-4 text-[13px] font-semibold text-ink no-underline transition-colors hover:bg-[#f3f4f6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage";
const btnChip = "inline-flex min-h-8 items-center gap-1 rounded-full border border-[#d5dae0] bg-white px-3 text-xs font-semibold text-ink/80 transition-colors hover:bg-[#f3f4f6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage disabled:cursor-not-allowed disabled:opacity-50";

function isValidDecimal(value: string, required: boolean, max: number) {
  if (!value.trim()) return !required;
  return /^\d{1,10}(\.\d{1,2})?$/.test(value) && Number(value) > 0 && Number(value) <= max;
}

function FieldFeedback({ touched, valid, invalidText, validText = "" }: { touched: boolean; valid: boolean; invalidText: string; validText?: string }) {
  if (!touched || (valid && !validText)) return null;
  return <small className={`flex items-center gap-1 text-xs leading-4 ${valid ? "text-olive" : "text-brass"}`} role="status" aria-live="polite">{valid ? <><span aria-hidden="true">✓</span> {validText}</> : invalidText}</small>;
}

export function ProductForm({ product, suggestedCode, categories, onSuccess, onCancel }: { product?: ProductFormValues; suggestedCode?: string; categories: ProductCategoryOption[]; onSuccess?: (message: string) => void; onCancel?: () => void }) {
  const isEditing = Boolean(product?.id);
  const action = product?.id
    ? updateProductAction.bind(null, product.id)
    : createProductAction;
  const [state, formAction, pending] = useActionState(action, initialState);
  const { formRef, preserveBeforeSubmit } = usePreserveFormOnError(state);
  const successHandled = useRef(false);
  const initialImageUrls = product?.imagenesUrl?.length ? product.imagenesUrl : product?.imagenUrl ? [product.imagenUrl] : [];
  const initialImageIds = product?.imagenesPublicId?.length ? product.imagenesPublicId : product?.imagenPublicId ? [product.imagenPublicId] : [];
  const [imageUrls, setImageUrls] = useState<string[]>(initialImageUrls);
  const [imageIds, setImageIds] = useState<string[]>(initialImageIds);
  const [selectedImages, setSelectedImages] = useState<File[]>([]);
  const [selectedPreviews, setSelectedPreviews] = useState<string[]>([]);
  const previewUrls = useRef<string[]>([]);
  const [imageStatus, setImageStatus] = useState("");
  const [imageIsUploading, setImageIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitLock = useRef(false);
  const [transitionPending, startTransition] = useTransition();
  const [colors, setColors] = useState<string[]>(product?.colores.map((color) => color.nombre) ?? []);
  const [newColor, setNewColor] = useState("");
  const [colorMessage, setColorMessage] = useState("");
  const [nameValue, setNameValue] = useState(product?.nombre ?? "");
  const [categoryValue, setCategoryValue] = useState(product?.categoriaId ?? "");
  const [priceValue, setPriceValue] = useState(product?.precio ?? "");
  const [stockValue, setStockValue] = useState(String(product?.stock ?? 0));
  const [heightValue, setHeightValue] = useState(product?.alto ?? "");
  const [widthValue, setWidthValue] = useState(product?.ancho ?? "");
  const [depthValue, setDepthValue] = useState(product?.profundidad ?? "");
  const [touched, setTouched] = useState({ name: false, category: false, price: false, stock: false, height: false, width: false, depth: false });
  const nameValid = nameValue.trim().length >= 2 && nameValue.trim().length <= 120;
  const priceValid = isValidDecimal(priceValue, true, 9999999999.99);
  const stockValid = /^\d{1,8}$/.test(stockValue);
  const heightValid = isValidDecimal(heightValue, false, 999999.99);
  const widthValid = isValidDecimal(widthValue, false, 999999.99);
  const depthValid = isValidDecimal(depthValue, false, 999999.99);
  const imageOk = imageStatus.includes("correctamente") || imageStatus.includes("seleccionada");

  useEffect(() => {
    if (state.status !== "success" || !onSuccess || successHandled.current) return;
    successHandled.current = true;
    onSuccess(state.message);
  }, [state, onSuccess]);

  useEffect(() => () => previewUrls.current.forEach((url) => URL.revokeObjectURL(url)), []);

  function addColor(value = newColor) {
    const name = value.trim().replace(/\s+/g, " ");
    if (!name) return;
    if (name.length > 40) {
      setColorMessage("Cada color puede tener hasta 40 caracteres.");
      return;
    }
    if (colors.some((color) => color.toLocaleLowerCase("es") === name.toLocaleLowerCase("es"))) {
      setColorMessage("Ese color ya está agregado a este producto.");
      return;
    }
    if (colors.length >= 20) {
      setColorMessage("Puedes agregar hasta 20 colores por producto.");
      return;
    }
    setColors((current) => [...current, name]);
    setNewColor("");
    setColorMessage("");
  }

  function selectImages(files: FileList | null) {
    if (!files?.length) return;
    const incoming = Array.from(files);
    if (imageUrls.length + selectedImages.length + incoming.length > 20) {
      setImageStatus("Puedes registrar hasta 20 imágenes por producto.");
      return;
    }
    const invalid = incoming.find((file) => !file.type.startsWith("image/") || file.size > 10 * 1024 * 1024);
    if (invalid) {
      setImageStatus(!invalid.type.startsWith("image/") ? "Selecciona solo archivos de imagen." : "Cada imagen puede pesar hasta 10 MB.");
      return;
    }
    setSelectedImages((current) => [...current, ...incoming]);
    const previews = incoming.map((file) => URL.createObjectURL(file));
    previewUrls.current.push(...previews);
    setSelectedPreviews((current) => [...current, ...previews]);
    setImageStatus(`${incoming.length} imagen${incoming.length === 1 ? " seleccionada" : "es seleccionadas"}; se subirán al guardar el producto.`);
  }

  async function uploadImage(file: File) {
    const signed = await createProductImageSignature();
    if (!signed.ok) throw new Error(signed.message);

    const body = new FormData();
    body.append("file", file);
    body.append("api_key", signed.apiKey);
    body.append("timestamp", String(signed.timestamp));
    body.append("folder", signed.folder);
    body.append("signature", signed.signature);
    const response = await fetch(`https://api.cloudinary.com/v1_1/${signed.cloudName}/image/upload`, { method: "POST", body });
    const result = await response.json() as { secure_url?: string; public_id?: string; error?: { message?: string } };
    if (!response.ok || !result.secure_url || !result.public_id) {
      throw new Error(result.error?.message ?? "Cloudinary no pudo cargar la imagen.");
    }
    return { url: result.secure_url, publicId: result.public_id };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    preserveBeforeSubmit(event);
    if (submitLock.current) return;
    submitLock.current = true;
    setIsSubmitting(true);
    const form = event.currentTarget;
    const formData = new FormData(form);
    formData.delete("imagen");

    try {
      if (selectedImages.length) {
        setImageIsUploading(true);
        setImageStatus("Guardando imágenes en Cloudinary…");
        const uploaded = await Promise.all(selectedImages.map(uploadImage));
        const nextUrls = [...imageUrls, ...uploaded.map((image) => image.url)];
        const nextIds = [...imageIds, ...uploaded.map((image) => image.publicId)];
        setImageUrls(nextUrls);
        setImageIds(nextIds);
        setSelectedImages([]);
        setSelectedPreviews([]);
        const imageInput = form.elements.namedItem("imagen");
        if (imageInput instanceof HTMLInputElement) imageInput.value = "";
        formData.set("imagenUrl", nextUrls[0] ?? "");
        formData.set("imagenPublicId", nextIds[0] ?? "");
        formData.set("imagenesUrl", JSON.stringify(nextUrls));
        formData.set("imagenesPublicId", JSON.stringify(nextIds));
        setImageStatus("Imágenes cargadas correctamente.");
      } else {
        formData.set("imagenesUrl", JSON.stringify(imageUrls));
        formData.set("imagenesPublicId", JSON.stringify(imageIds));
      }
      startTransition(() => formAction(formData));
    } catch (error) {
      setImageStatus(error instanceof Error ? error.message : "No se pudo cargar la imagen.");
    } finally {
      setImageIsUploading(false);
      setIsSubmitting(false);
      submitLock.current = false;
    }
  }

  const busy = pending || imageIsUploading || isSubmitting || transitionPending;

  return (
    <section className={onSuccess ? "min-h-0 flex-1 overflow-y-auto" : "overflow-hidden rounded-card border border-line bg-ivory shadow-card"}>
      <form action={formAction} className="px-4 pt-4 sm:px-5" ref={formRef} onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-3">
          <div className="grid content-start gap-1.5">
            <label className={labelClass} htmlFor="codigo">Código</label>
            <Input className="cursor-not-allowed select-none font-mono text-muted read-only:bg-[#f3f4f6]" id="codigo" name="codigo" type="text" minLength={2} maxLength={40} pattern="[A-Za-z0-9_-]+" defaultValue={product?.codigo ?? suggestedCode ?? ""} readOnly required tabIndex={-1} aria-describedby="codigo-ayuda" onCopy={(event) => event.preventDefault()} onCut={(event) => event.preventDefault()} onPaste={(event) => event.preventDefault()} />
            {!isEditing && <small className="text-xs text-muted" id="codigo-ayuda">Se confirma al guardar.</small>}
          </div>
          <div className="grid content-start gap-1.5 sm:col-span-2">
            <label className={labelClass} htmlFor="nombre">Nombre del producto</label>
            <Input id="nombre" name="nombre" type="text" minLength={2} maxLength={120} value={nameValue} data-valid={touched.name && nameValid} onChange={(event) => setNameValue(event.target.value)} onFocus={() => setTouched((current) => ({ ...current, name: true }))} aria-invalid={touched.name && !nameValid} aria-describedby="producto-nombre-feedback" required />
            <span id="producto-nombre-feedback"><FieldFeedback touched={touched.name} valid={nameValid} invalidText={nameValue.trim() ? `Ingresa al menos ${Math.max(0, 2 - nameValue.trim().length)} caracteres más.` : "Ingresa el nombre del producto."} validText="Nombre válido." /></span>
          </div>

          <div className="grid content-start gap-1.5">
            <div className="flex items-center justify-between gap-2"><label className={labelClass} htmlFor="categoriaId">Categoría</label><ProductCategoryManager categories={categories} /></div>
            <Select id="categoriaId" name="categoriaId" value={categoryValue} data-valid={touched.category && Boolean(categoryValue)} onChange={(event) => setCategoryValue(event.target.value)} onFocus={() => setTouched((current) => ({ ...current, category: true }))} aria-invalid={touched.category && !categoryValue} aria-describedby="producto-categoria-feedback" required>
              <option value="" disabled>Selecciona una categoría</option>
              {categories.map((category) => <option key={category.id} value={category.id}>{category.nombre}</option>)}
            </Select>
            <span id="producto-categoria-feedback"><FieldFeedback touched={touched.category} valid={Boolean(categoryValue)} invalidText="Selecciona una categoría." /></span>
          </div>
          <div className="grid content-start gap-1.5">
            <label className={labelClass} htmlFor="precio">Precio (S/)</label>
            <Input id="precio" name="precio" type="number" min="0.01" step="0.01" max="9999999999.99" placeholder="0.00" value={priceValue} data-valid={touched.price && priceValid} onChange={(event) => setPriceValue(event.target.value)} onFocus={() => setTouched((current) => ({ ...current, price: true }))} aria-invalid={touched.price && !priceValid} aria-describedby="producto-precio-feedback" required />
            <span id="producto-precio-feedback"><FieldFeedback touched={touched.price} valid={priceValid} invalidText="Ingresa un precio mayor que cero, con hasta 2 decimales." /></span>
          </div>
          <div className="grid content-start gap-1.5">
            <label className={labelClass} htmlFor="stock">Stock <span className="text-xs font-normal text-muted">unidades</span></label>
            <Input className="read-only:cursor-not-allowed read-only:bg-[#f3f4f6]" id="stock" name="stock" type="number" min="0" max="99999999" step="1" value={stockValue} data-valid={touched.stock && stockValid} onChange={(event) => setStockValue(event.target.value)} onFocus={() => setTouched((current) => ({ ...current, stock: true }))} aria-invalid={touched.stock && !stockValid} aria-describedby="producto-stock-feedback" readOnly={isEditing} required />
            <small className="text-xs leading-4 text-muted">{isEditing ? "Se modifica desde Inventario." : "Con colores, se asigna al primero."}</small>
            <span id="producto-stock-feedback"><FieldFeedback touched={touched.stock} valid={stockValid} invalidText="Ingresa un entero de 0 a 99,999,999." /></span>
          </div>

          <div className="grid content-start gap-1.5">
            <label className={labelClass} htmlFor="alto">Alto (cm){optionalTag}</label>
            <Input id="alto" name="alto" type="number" min="0.01" step="0.01" max="999999.99" placeholder="—" value={heightValue} data-valid={touched.height && heightValid && Boolean(heightValue)} onChange={(event) => setHeightValue(event.target.value)} onFocus={() => setTouched((current) => ({ ...current, height: true }))} aria-invalid={touched.height && !heightValid} aria-describedby="producto-alto-feedback" />
            <span id="producto-alto-feedback"><FieldFeedback touched={touched.height} valid={heightValid} invalidText="Ingresa un valor mayor que cero o deja el campo vacío." /></span>
          </div>
          <div className="grid content-start gap-1.5">
            <label className={labelClass} htmlFor="ancho">Ancho (cm){optionalTag}</label>
            <Input id="ancho" name="ancho" type="number" min="0.01" step="0.01" max="999999.99" placeholder="—" value={widthValue} data-valid={touched.width && widthValid && Boolean(widthValue)} onChange={(event) => setWidthValue(event.target.value)} onFocus={() => setTouched((current) => ({ ...current, width: true }))} aria-invalid={touched.width && !widthValid} aria-describedby="producto-ancho-feedback" />
            <span id="producto-ancho-feedback"><FieldFeedback touched={touched.width} valid={widthValid} invalidText="Ingresa un valor mayor que cero o deja el campo vacío." /></span>
          </div>
          <div className="grid content-start gap-1.5">
            <label className={labelClass} htmlFor="profundidad">Profundidad (cm){optionalTag}</label>
            <Input id="profundidad" name="profundidad" type="number" min="0.01" step="0.01" max="999999.99" placeholder="—" value={depthValue} data-valid={touched.depth && depthValid && Boolean(depthValue)} onChange={(event) => setDepthValue(event.target.value)} onFocus={() => setTouched((current) => ({ ...current, depth: true }))} aria-invalid={touched.depth && !depthValid} aria-describedby="producto-fondo-feedback" />
            <span id="producto-fondo-feedback"><FieldFeedback touched={touched.depth} valid={depthValid} invalidText="Ingresa un valor mayor que cero o deja el campo vacío." /></span>
          </div>

          <div className="grid gap-2 rounded-lg border border-line bg-[#f8f9fa] p-3 sm:col-span-3">
            <div className="flex items-center justify-between gap-3">
              <label className={labelClass} htmlFor="nuevo-color">Colores <span className="text-xs font-normal text-muted">· el stock por color se registra en Inventario</span></label>
              <span className="text-xs text-muted">{colors.length}/20</span>
            </div>
            <input id="colores" name="colores" type="hidden" value={colors.join("\n")} />
            <div className="flex gap-2">
              <Input className="min-w-0 flex-1" id="nuevo-color" type="text" value={newColor} maxLength={40} placeholder="Ej. Wengué" onChange={(event) => { setNewColor(event.target.value); setColorMessage(""); }} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); addColor(); } }} />
              <button className={`${btnGhost} shrink-0`} type="button" onClick={() => addColor()} disabled={!newColor.trim() || colors.length >= 20}>Agregar</button>
            </div>
            <div className="flex flex-wrap gap-1.5" aria-label="Colores sugeridos">
              {["Wengué", "Rosado", "Blanco", "Negro", "Nogal"].filter((suggestion) => !colors.some((color) => color.toLocaleLowerCase("es") === suggestion.toLocaleLowerCase("es"))).map((suggestion) => <button className={btnChip} key={suggestion} type="button" onClick={() => addColor(suggestion)} disabled={colors.length >= 20}>+ {suggestion}</button>)}
            </div>
            {colorMessage && <small className="text-xs font-medium text-mahogany" role="status">{colorMessage}</small>}
            {colors.length > 0 && <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0" aria-label="Colores agregados">{colors.map((color) => <li className="inline-flex items-center gap-1 rounded-full bg-[#e6eef2] py-0.5 pl-2.5 pr-1 text-xs font-semibold text-sage" key={color}>{color}<button className="grid size-5 place-items-center rounded-full border-0 bg-transparent text-sage/70 transition-colors hover:bg-mahogany/10 hover:text-mahogany" type="button" onClick={() => setColors((current) => current.filter((item) => item !== color))} aria-label={`Quitar color ${color}`}>×</button></li>)}</ul>}
            {isEditing && <small className="text-xs text-muted">Si un color tiene stock o movimientos, primero ajusta su inventario antes de quitarlo.</small>}
          </div>

          <div className="grid gap-3 sm:col-span-3 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <label className={labelClass} htmlFor="descripcion">Descripción{optionalTag}</label>
              <Textarea id="descripcion" name="descripcion" rows={2} maxLength={5000} defaultValue={product?.descripcion ?? ""} />
            </div>
            <div className="grid gap-1.5">
              <label className={labelClass} htmlFor="caracteristicas">Características{optionalTag}</label>
              <Textarea id="caracteristicas" name="caracteristicas" rows={2} maxLength={5000} placeholder="Materiales, acabados u otros detalles" defaultValue={product?.caracteristicas ?? ""} />
            </div>
          </div>

          <div className="grid gap-1.5 sm:col-span-3">
            <label className={labelClass} htmlFor="imagen">Imágenes<span className="text-xs font-normal text-muted"> · opcional · máximo 10 MB por archivo</span></label>
            <Input className="h-auto cursor-pointer py-1.5 file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-sage/10 file:px-3 file:py-1 file:text-xs file:font-semibold file:text-sage" id="imagen" name="imagen" type="file" accept="image/*" multiple onChange={(event) => selectImages(event.target.files)} disabled={imageIsUploading || pending || transitionPending} />
            <input type="hidden" name="imagenUrl" value={imageUrls[0] ?? ""} />
            <input type="hidden" name="imagenPublicId" value={imageIds[0] ?? ""} />
            <input type="hidden" name="imagenesUrl" value={JSON.stringify(imageUrls)} />
            <input type="hidden" name="imagenesPublicId" value={JSON.stringify(imageIds)} />
            {imageStatus && <small className={`text-xs ${imageOk ? "text-olive" : imageStatus.startsWith("Guardando") ? "text-muted" : "text-mahogany"}`} role="status">{imageStatus}</small>}
            {imageUrls.length + selectedPreviews.length > 0 && <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">{[...imageUrls, ...selectedPreviews].map((url, index) => <img className="h-20 w-full rounded-lg border border-line bg-[#f8f9fa] object-contain" src={url} alt={`Vista previa ${index + 1} del producto`} key={`${url}-${index}`} />)}</div>}
          </div>
        </div>

        {onSuccess ? <ToastMessage state={state.status === "error" ? state : { status: "idle", message: "" }} /> : <ToastRedirect state={state} href="/productos" />}
        {!onSuccess && state.status === "success" && (
          <Link className="mt-3 inline-flex text-sm font-semibold text-sage underline-offset-4 hover:underline" href="/productos">Volver a la lista de productos</Link>
        )}

        <div className="sticky bottom-0 -mx-4 mt-4 flex flex-col-reverse justify-end gap-2 border-t border-line bg-white px-4 py-3 sm:-mx-5 sm:flex-row sm:items-center sm:px-5">
          {onCancel ? (
            <button className={btnGhost} type="button" onClick={onCancel}>Cancelar</button>
          ) : (
            <Link className={btnGhost} href="/productos">Cancelar</Link>
          )}
          <button className={btnPrimary} type="submit" disabled={busy}>
            {imageIsUploading ? "Guardando imágenes…" : busy ? "Guardando…" : isEditing ? "Guardar cambios" : "Registrar producto"}
          </button>
        </div>
      </form>
    </section>
  );
}