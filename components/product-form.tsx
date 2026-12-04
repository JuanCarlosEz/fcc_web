"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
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
  stock: number;
};

const initialState: ProductFormState = { status: "idle", message: "" };

export function ProductForm({ product, suggestedCode, categories, onSuccess, onCancel }: { product?: ProductFormValues; suggestedCode?: string; categories: ProductCategoryOption[]; onSuccess?: (message: string) => void; onCancel?: () => void }) {
  const isEditing = Boolean(product?.id);
  const action = product?.id
    ? updateProductAction.bind(null, product.id)
    : createProductAction;
  const [state, formAction, pending] = useActionState(action, initialState);
  const { formRef, preserveBeforeSubmit } = usePreserveFormOnError(state);
  const successHandled = useRef(false);
  const [imageUrl, setImageUrl] = useState(product?.imagenUrl ?? "");
  const [imagePublicId, setImagePublicId] = useState(product?.imagenPublicId ?? "");
  const [imageStatus, setImageStatus] = useState("");
  const [imageIsUploading, setImageIsUploading] = useState(false);
  const [colors, setColors] = useState<string[]>(product?.colores.map((color) => color.nombre) ?? []);
  const [newColor, setNewColor] = useState("");
  const [colorMessage, setColorMessage] = useState("");

  useEffect(() => {
    if (state.status !== "success" || !onSuccess || successHandled.current) return;
    successHandled.current = true;
    onSuccess(state.message);
  }, [state, onSuccess]);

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

  async function uploadImage(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setImageStatus("Selecciona un archivo de imagen.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setImageStatus("La imagen no puede superar 10 MB.");
      return;
    }

    setImageIsUploading(true);
    setImageStatus("Cargando imagen a Cloudinary…");
    try {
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
      setImageUrl(result.secure_url);
      setImagePublicId(result.public_id);
      setImageStatus("Imagen cargada correctamente.");
    } catch (error) {
      setImageStatus(error instanceof Error ? error.message : "No se pudo cargar la imagen.");
    } finally {
      setImageIsUploading(false);
    }
  }

  return (
    <section className="product-form-card overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm" aria-labelledby="product-form-title">
      <div className="product-form-heading border-b border-stone-200 px-5 py-4 sm:px-6">
        <div>
          <h2 className="text-base font-semibold text-ink" id="product-form-title">{isEditing ? "Datos del producto" : "Datos del nuevo producto"}</h2>
          <p className="mt-1 text-xs text-muted">Completa el código, las características, el precio y los colores disponibles.</p>
        </div>
      </div>

      <form action={formAction} className="product-form p-5 sm:p-6" ref={formRef} onSubmit={preserveBeforeSubmit}>
        <div className="product-form-grid grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
          <div className="grid content-start gap-2">
            <label className="text-sm font-medium text-stone-700" htmlFor="codigo">Código</label>
            <Input className="bg-stone-100 font-mono" id="codigo" name="codigo" type="text" minLength={2} maxLength={40} pattern="[A-Za-z0-9_-]+" defaultValue={product?.codigo ?? suggestedCode ?? ""} readOnly required aria-describedby="codigo-ayuda" />
            {!isEditing && <small className="text-xs text-muted" id="codigo-ayuda">Código sugerido automáticamente; se confirmará al guardar.</small>}
          </div>
          <div className="grid content-start gap-2">
            <label className="text-sm font-medium text-stone-700" htmlFor="nombre">Nombre del producto</label>
            <Input id="nombre" name="nombre" type="text" minLength={2} maxLength={120} defaultValue={product?.nombre ?? ""} required />
          </div>
          <div className="grid content-start gap-2">
            <div className="category-field-heading flex flex-wrap items-center justify-between gap-2"><label className="text-sm font-medium text-stone-700" htmlFor="categoriaId">Categoría</label><ProductCategoryManager categories={categories} /></div>
            <Select id="categoriaId" name="categoriaId" defaultValue={product?.categoriaId ?? ""} required>
              <option value="" disabled>Selecciona una categoría</option>
              {categories.map((category) => <option key={category.id} value={category.id}>{category.nombre}</option>)}
            </Select>
          </div>
          <div className="grid content-start gap-2">
            <label className="text-sm font-medium text-stone-700" htmlFor="precio">Precio (S/)</label>
            <Input id="precio" name="precio" type="number" min="0.01" step="0.01" max="9999999999.99" placeholder="0.00" defaultValue={product?.precio ?? ""} required />
          </div>
          <div className="grid content-start gap-2">
            <label className="text-sm font-medium text-stone-700" htmlFor="stock">Stock disponible <span className="text-xs font-normal text-muted">unidades</span></label>
            <Input id="stock" name="stock" type="number" min="0" max="99999999" step="1" defaultValue={product?.stock ?? "0"} readOnly={isEditing} required />
            <small className="text-xs leading-5 text-muted">{isEditing ? "El stock se modifica desde Inventario para conservar el historial." : "Al crear colores, el stock inicial se asigna al primer color; luego podrás distribuirlo desde Inventario."}</small>
          </div>
          <div className="grid content-start gap-2">
            <label className="text-sm font-medium text-stone-700" htmlFor="alto">Alto (cm) <span className="text-xs font-normal text-muted">opcional</span></label>
            <Input id="alto" name="alto" type="number" min="0.01" step="0.01" max="999999.99" placeholder="0.00" defaultValue={product?.alto ?? ""} />
          </div>
          <div className="grid content-start gap-2">
            <label className="text-sm font-medium text-stone-700" htmlFor="ancho">Ancho (cm) <span className="text-xs font-normal text-muted">opcional</span></label>
            <Input id="ancho" name="ancho" type="number" min="0.01" step="0.01" max="999999.99" placeholder="0.00" defaultValue={product?.ancho ?? ""} />
          </div>
          <div className="grid content-start gap-2">
            <label className="text-sm font-medium text-stone-700" htmlFor="profundidad">Profundidad (cm) <span className="text-xs font-normal text-muted">opcional</span></label>
            <Input id="profundidad" name="profundidad" type="number" min="0.01" step="0.01" max="999999.99" placeholder="0.00" defaultValue={product?.profundidad ?? ""} />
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
            <label className="text-sm font-medium text-stone-700" htmlFor="imagen">Imagen <span className="text-xs font-normal text-muted">opcional · máximo 10 MB</span></label>
            <Input className="h-auto cursor-pointer py-2 file:mr-3 file:rounded-md file:border-0 file:bg-sage/10 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-sage" id="imagen" name="imagen" type="file" accept="image/*" onChange={(event) => uploadImage(event.target.files?.[0])} disabled={imageIsUploading} />
            <input type="hidden" name="imagenUrl" value={imageUrl} />
            <input type="hidden" name="imagenPublicId" value={imagePublicId} />
            {imageStatus && <small className={`text-xs ${imageStatus.includes("correctamente") ? "text-sage" : imageStatus.startsWith("Cargando") ? "text-muted" : "text-red-700"}`} role="status">{imageStatus}</small>}
            {imageUrl && <img className="product-image-preview max-h-56 w-full max-w-xs rounded-lg border border-stone-200 bg-stone-50 object-contain" src={imageUrl} alt="Vista previa de la imagen del producto" />}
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
          <Button className="min-w-40 bg-sage hover:bg-walnut" type="submit" disabled={pending || imageIsUploading}>
            {imageIsUploading ? "Cargando imagen…" : pending ? "Guardando…" : isEditing ? "Guardar cambios" : "Registrar producto"}
          </Button>
        </div>
      </form>
    </section>
  );
}
