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
import { Button } from "@/components/ui/button";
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
const inputBase = "block h-11 w-full min-w-0 rounded-lg border bg-white px-3 text-sm text-ink outline-none transition focus:ring-2";
const inputNeutral = "border-stone-300 focus:border-sage focus:ring-sage/20";
const inputValid = "border-emerald-500 focus:border-emerald-600 focus:ring-emerald-500/20";

function isValidDecimal(value: string, required: boolean, max: number) {
  if (!value.trim()) return !required;
  return /^\d{1,10}(\.\d{1,2})?$/.test(value) && Number(value) > 0 && Number(value) <= max;
}

function FieldFeedback({ touched, valid, invalidText, validText = "Dato válido." }: { touched: boolean; valid: boolean; invalidText: string; validText?: string }) {
  if (!touched) return <small className="min-h-4 text-xs leading-4" aria-hidden="true"> </small>;
  return <small className={`flex min-h-4 items-center gap-1 text-xs leading-4 ${valid ? "text-emerald-700" : "text-amber-700"}`} role="status" aria-live="polite">{valid ? <><span aria-hidden="true">✓</span> {validText}</> : invalidText}</small>;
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

  return (
    <section className="product-form-card min-h-0 flex-1 overflow-y-auto rounded-xl border border-stone-200 bg-white shadow-sm" aria-labelledby="product-form-title">
      <div className="product-form-heading border-b border-stone-200 px-5 py-4 sm:px-6">
        <div>
          <h2 className="text-base font-semibold text-ink" id="product-form-title">{isEditing ? "Datos del producto" : "Datos del nuevo producto"}</h2>
          <p className="mt-1 text-xs text-muted">Completa el código, las características, el precio y los colores disponibles.</p>
        </div>
      </div>

      <form action={formAction} className="product-form p-5 sm:p-6" ref={formRef} onSubmit={handleSubmit}>
        <div className="product-form-grid grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
          <div className="grid content-start gap-2">
            <label className="text-sm font-medium text-stone-700" htmlFor="codigo">Código</label>
            <Input className="select-none cursor-not-allowed bg-stone-100 font-mono text-stone-600" id="codigo" name="codigo" type="text" minLength={2} maxLength={40} pattern="[A-Za-z0-9_-]+" defaultValue={product?.codigo ?? suggestedCode ?? ""} readOnly required tabIndex={-1} aria-describedby="codigo-ayuda" onCopy={(event) => event.preventDefault()} onCut={(event) => event.preventDefault()} onPaste={(event) => event.preventDefault()} />
            {!isEditing && <small className="text-xs text-muted" id="codigo-ayuda">Código sugerido automáticamente; se confirmará al guardar.</small>}
          </div>
          <div className="grid content-start gap-2">
            <label className="text-sm font-medium text-stone-700" htmlFor="nombre">Nombre del producto</label>
            <Input className={`${inputBase} ${touched.name && nameValid ? inputValid : inputNeutral}`} id="nombre" name="nombre" type="text" minLength={2} maxLength={120} value={nameValue} onChange={(event) => setNameValue(event.target.value)} onFocus={() => setTouched((current) => ({ ...current, name: true }))} aria-invalid={touched.name && !nameValid} aria-describedby="producto-nombre-feedback" required />
            <span id="producto-nombre-feedback"><FieldFeedback touched={touched.name} valid={nameValid} invalidText={nameValue.trim() ? `Ingresa al menos ${Math.max(0, 2 - nameValue.trim().length)} caracteres más.` : "Ingresa el nombre del producto."} validText="Nombre válido." /></span>
          </div>
          <div className="grid content-start gap-2">
            <div className="category-field-heading flex flex-wrap items-center justify-between gap-2"><label className="text-sm font-medium text-stone-700" htmlFor="categoriaId">Categoría</label><ProductCategoryManager categories={categories} /></div>
            <Select className={`${inputBase} ${touched.category && categoryValue ? inputValid : inputNeutral}`} id="categoriaId" name="categoriaId" value={categoryValue} onChange={(event) => setCategoryValue(event.target.value)} onFocus={() => setTouched((current) => ({ ...current, category: true }))} aria-invalid={touched.category && !categoryValue} aria-describedby="producto-categoria-feedback" required>
              <option value="" disabled>Selecciona una categoría</option>
              {categories.map((category) => <option key={category.id} value={category.id}>{category.nombre}</option>)}
            </Select>
            <span id="producto-categoria-feedback"><FieldFeedback touched={touched.category} valid={Boolean(categoryValue)} invalidText="Selecciona una categoría." validText="Categoría seleccionada." /></span>
          </div>
          <div className="grid content-start gap-2">
            <label className="text-sm font-medium text-stone-700" htmlFor="precio">Precio (S/)</label>
            <Input className={`${inputBase} ${touched.price && priceValid ? inputValid : inputNeutral}`} id="precio" name="precio" type="number" min="0.01" step="0.01" max="9999999999.99" placeholder="0.00" value={priceValue} onChange={(event) => setPriceValue(event.target.value)} onFocus={() => setTouched((current) => ({ ...current, price: true }))} aria-invalid={touched.price && !priceValid} aria-describedby="producto-precio-feedback" required />
            <span id="producto-precio-feedback"><FieldFeedback touched={touched.price} valid={priceValid} invalidText="Ingresa un precio mayor que cero y con hasta 2 decimales." validText="Precio válido." /></span>
          </div>
          <div className="grid content-start gap-2">
            <label className="text-sm font-medium text-stone-700" htmlFor="stock">Stock disponible <span className="text-xs font-normal text-muted">unidades</span></label>
            <Input className={`${inputBase} ${touched.stock && stockValid ? inputValid : inputNeutral} ${isEditing ? "cursor-not-allowed bg-stone-100" : ""}`} id="stock" name="stock" type="number" min="0" max="99999999" step="1" value={stockValue} onChange={(event) => setStockValue(event.target.value)} onFocus={() => setTouched((current) => ({ ...current, stock: true }))} aria-invalid={touched.stock && !stockValid} aria-describedby="producto-stock-feedback" readOnly={isEditing} required />
            <small className="text-xs leading-5 text-muted">{isEditing ? "El stock se modifica desde Inventario para conservar el historial." : "Al crear colores, el stock inicial se asigna al primer color; luego podrás distribuirlo desde Inventario."}</small>
            <span id="producto-stock-feedback"><FieldFeedback touched={touched.stock} valid={stockValid} invalidText="Ingresa un número entero de 0 a 99,999,999." validText="Stock válido." /></span>
          </div>
          <div className="grid content-start gap-2">
            <label className="text-sm font-medium text-stone-700" htmlFor="alto">Alto (cm) <span className="text-xs font-normal text-muted">opcional</span></label>
            <Input className={`${inputBase} ${touched.height && heightValid ? inputValid : inputNeutral}`} id="alto" name="alto" type="number" min="0.01" step="0.01" max="999999.99" placeholder="Opcional" value={heightValue} onChange={(event) => setHeightValue(event.target.value)} onFocus={() => setTouched((current) => ({ ...current, height: true }))} aria-invalid={touched.height && !heightValid} aria-describedby="producto-alto-feedback" />
            <span id="producto-alto-feedback"><FieldFeedback touched={touched.height} valid={heightValid} invalidText="Ingresa un valor mayor que cero o deja el campo vacío." validText={heightValue ? "Medida válida." : "Campo opcional."} /></span>
          </div>
          <div className="grid content-start gap-2">
            <label className="text-sm font-medium text-stone-700" htmlFor="ancho">Ancho (cm) <span className="text-xs font-normal text-muted">opcional</span></label>
            <Input className={`${inputBase} ${touched.width && widthValid ? inputValid : inputNeutral}`} id="ancho" name="ancho" type="number" min="0.01" step="0.01" max="999999.99" placeholder="Opcional" value={widthValue} onChange={(event) => setWidthValue(event.target.value)} onFocus={() => setTouched((current) => ({ ...current, width: true }))} aria-invalid={touched.width && !widthValid} aria-describedby="producto-ancho-feedback" />
            <span id="producto-ancho-feedback"><FieldFeedback touched={touched.width} valid={widthValid} invalidText="Ingresa un valor mayor que cero o deja el campo vacío." validText={widthValue ? "Medida válida." : "Campo opcional."} /></span>
          </div>
          <div className="grid content-start gap-2">
            <label className="text-sm font-medium text-stone-700" htmlFor="profundidad">Profundidad (cm) <span className="text-xs font-normal text-muted">opcional</span></label>
            <Input className={`${inputBase} ${touched.depth && depthValid ? inputValid : inputNeutral}`} id="profundidad" name="profundidad" type="number" min="0.01" step="0.01" max="999999.99" placeholder="Opcional" value={depthValue} onChange={(event) => setDepthValue(event.target.value)} onFocus={() => setTouched((current) => ({ ...current, depth: true }))} aria-invalid={touched.depth && !depthValid} aria-describedby="producto-fondo-feedback" />
            <span id="producto-fondo-feedback"><FieldFeedback touched={touched.depth} valid={depthValid} invalidText="Ingresa un valor mayor que cero o deja el campo vacío." validText={depthValue ? "Medida válida." : "Campo opcional."} /></span>
          </div>
          <div className="product-field-full product-colors-editor col-span-full grid gap-3 rounded-xl border border-stone-200 bg-stone-50/60 p-4">
            <div className="product-colors-heading flex flex-wrap items-start justify-between gap-3"><div className="grid gap-1"><label className="text-sm font-semibold text-ink" htmlFor="nuevo-color">Colores del producto</label><small className="text-xs leading-5 text-muted">Agrega Wengué, Rosado u otro color. Luego podrás registrar su stock en Inventario.</small></div><span className="text-xs text-muted">{colors.length}/20</span></div>
            <input id="colores" name="colores" type="hidden" value={colors.join("\n")} />
            <div className="product-color-entry flex flex-col gap-2 sm:flex-row"><Input className="min-w-0 flex-1" id="nuevo-color" type="text" value={newColor} maxLength={40} placeholder="Ej. Wengué" onChange={(event) => { setNewColor(event.target.value); setColorMessage(""); }} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); addColor(); } }} /><Button type="button" onClick={() => addColor()} disabled={!newColor.trim() || colors.length >= 20}>Agregar color</Button></div>
            <div className="product-color-suggestions flex flex-wrap gap-2" aria-label="Colores sugeridos">{["Wengué", "Rosado", "Blanco", "Negro", "Nogal"].filter((suggestion) => !colors.some((color) => color.toLocaleLowerCase("es") === suggestion.toLocaleLowerCase("es"))).map((suggestion) => <Button key={suggestion} variant="outline" size="sm" type="button" onClick={() => addColor(suggestion)} disabled={colors.length >= 20}>+ {suggestion}</Button>)}</div>
            {colorMessage && <small className="product-color-message text-xs font-medium text-red-700" role="status">{colorMessage}</small>}
            <ul className="product-color-edit-list m-0 flex list-none flex-wrap gap-2 p-0" aria-label="Colores agregados">{colors.map((color) => <li className="flex items-center gap-1 rounded-full border border-stone-200 bg-white py-1 pl-2 pr-1" key={color}><span className="product-color-chip text-xs font-medium text-stone-700">{color}</span><button className="rounded-full px-2 py-1 text-xs text-red-700 hover:bg-red-50" type="button" onClick={() => setColors((current) => current.filter((item) => item !== color))} aria-label={`Quitar color ${color}`}>Quitar</button></li>)}</ul>
            {isEditing && <small className="text-xs text-muted">Si un color tiene stock o movimientos, primero ajusta su inventario antes de quitarlo.</small>}
          </div>
          <div className="product-field-full col-span-full grid gap-2">
            <label className="text-sm font-medium text-stone-700" htmlFor="descripcion">Descripción <span className="text-xs font-normal text-muted">opcional</span></label>
            <Textarea id="descripcion" name="descripcion" rows={3} maxLength={5000} defaultValue={product?.descripcion ?? ""} />
          </div>
          <div className="product-field-full col-span-full grid gap-2">
            <label className="text-sm font-medium text-stone-700" htmlFor="caracteristicas">Características <span className="text-xs font-normal text-muted">opcional</span></label>
            <Textarea id="caracteristicas" name="caracteristicas" rows={3} maxLength={5000} placeholder="Materiales, acabados u otros detalles del producto" defaultValue={product?.caracteristicas ?? ""} />
          </div>
          <div className="product-field-full col-span-full grid gap-2">
            <label className="text-sm font-medium text-stone-700" htmlFor="imagen">Imágenes <span className="text-xs font-normal text-muted">opcional · varias imágenes · máximo 10 MB por archivo</span></label>
            <Input className="h-auto cursor-pointer py-2 file:mr-3 file:rounded-md file:border-0 file:bg-sage/10 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-sage" id="imagen" name="imagen" type="file" accept="image/*" multiple onChange={(event) => selectImages(event.target.files)} disabled={imageIsUploading || pending || transitionPending} />
            <input type="hidden" name="imagenUrl" value={imageUrls[0] ?? ""} />
            <input type="hidden" name="imagenPublicId" value={imageIds[0] ?? ""} />
            <input type="hidden" name="imagenesUrl" value={JSON.stringify(imageUrls)} />
            <input type="hidden" name="imagenesPublicId" value={JSON.stringify(imageIds)} />
            {imageStatus && <small className={`text-xs ${imageStatus.includes("correctamente") || imageStatus.includes("seleccionadas") || imageStatus.includes("seleccionada") ? "text-sage" : imageStatus.startsWith("Guardando") ? "text-muted" : "text-red-700"}`} role="status">{imageStatus}</small>}
            {imageUrls.length + selectedPreviews.length > 0 && <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{[...imageUrls, ...selectedPreviews].map((url, index) => <img className="product-image-preview h-32 w-full rounded-lg border border-stone-200 bg-stone-50 object-contain" src={url} alt={`Vista previa ${index + 1} del producto`} key={`${url}-${index}`} />)}</div>}
          </div>
        </div>

        {onSuccess ? <ToastMessage state={state.status === "error" ? state : { status: "idle", message: "" }} /> : <ToastRedirect state={state} href="/productos" />}
        {!onSuccess && state.status === "success" && (
          <Link className="success-list-link mt-3 inline-flex text-sm font-medium text-sage underline-offset-4 hover:underline" href="/productos">Volver a la lista de productos</Link>
        )}

        <div className="product-form-footer mt-6 flex flex-col-reverse justify-end gap-3 border-t border-stone-200 pt-5 sm:flex-row sm:items-center">
          {onCancel ? (
            <Button variant="outline" type="button" onClick={onCancel}>Cancelar</Button>
          ) : (
            <Link className="inline-flex min-h-10 items-center justify-center rounded-md border border-stone-300 bg-white px-4 text-sm font-medium text-stone-700 transition hover:bg-stone-50" href="/productos">Cancelar</Link>
          )}
          <Button className="min-w-40 bg-sage hover:bg-walnut" type="submit" disabled={pending || imageIsUploading || isSubmitting || transitionPending}>
            {imageIsUploading ? "Guardando imágenes…" : pending || isSubmitting || transitionPending ? "Guardando…" : isEditing ? "Guardar cambios" : "Registrar producto"}
          </Button>
        </div>
      </form>
    </section>
  );
}
