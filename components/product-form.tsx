"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, Check, ImagePlus, Images, Info, PackagePlus, Star, X } from "lucide-react";
import {
  createProductAction,
  updateProductAction,
  type ProductFormState,
} from "@/app/productos/actions";
import { ProductCategoryManager, type ProductCategoryOption } from "@/components/product-category-manager";
import { createProductImageSignature } from "@/app/productos/image-actions";
import { ToastMessage, ToastRedirect } from "@/components/toast-provider";
import { usePreserveFormOnError } from "@/components/use-preserve-form-on-error";
import { SuccessMorphButton } from "@/components/success-morph-button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { NEUTRAL_HEX, guessHex } from "@/lib/color-swatch";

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
  colores: { nombre: string; hex?: string | null }[];
  imagenUrl: string | null;
  imagenPublicId: string | null;
  imagenesUrl: string[];
  imagenesPublicId: string[];
  imagenesColor?: string[];
  stock: number;
};

type SavedImage = { kind: "saved"; key: string; url: string; publicId: string; color: string };
type NewImage = { kind: "new"; key: string; file: File; preview: string; color: string };
type ImageItem = SavedImage | NewImage;
type ColorItem = { nombre: string; hex: string };

const STEPS = [
  { n: 1, label: "Información" },
  { n: 2, label: "Medidas, colores e imágenes" },
] as const;

const initialState: ProductFormState = { status: "idle", message: "" };
const labelClass = "text-[13px] font-semibold leading-5 text-ink/80";
const optionalTag = <span className="text-xs font-normal text-muted"> · opcional</span>;
const btnPrimary = "inline-flex min-h-10 min-w-36 items-center justify-center gap-1.5 rounded-md bg-sage px-4 text-[13px] font-semibold text-white shadow-sm transition-colors hover:bg-sage-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60";
const btnGhost = "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-[#d5dae0] bg-white px-4 text-[13px] font-semibold text-ink no-underline transition-colors hover:bg-[#f3f4f6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage";
const colorInput = "cursor-pointer appearance-none border border-[#d5dae0] bg-transparent p-0 [&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch]:border-0 [&::-moz-color-swatch]:border-0";

function isValidDecimal(value: string, required: boolean, max: number) {
  if (!value.trim()) return !required;
  return /^\d{1,10}(\.\d{1,2})?$/.test(value) && Number(value) > 0 && Number(value) <= max;
}

function FieldFeedback({ touched, valid, invalidText, validText = "" }: { touched: boolean; valid: boolean; invalidText: string; validText?: string }) {
  if (!touched || (valid && !validText)) return null;
  return <small className={`flex items-center gap-1 text-xs leading-4 ${valid ? "text-green-700" : "text-red-600"}`} role="status" aria-live="polite">{valid ? <><span aria-hidden="true">✓</span> {validText}</> : invalidText}</small>;
}

export function ProductForm({ product, suggestedCode, categories, onSuccess, onCancel }: { product?: ProductFormValues; suggestedCode?: string; categories: ProductCategoryOption[]; onSuccess?: (message: string) => void; onCancel?: () => void }) {
  const isEditing = Boolean(product?.id);
  const action = product?.id
    ? updateProductAction.bind(null, product.id)
    : createProductAction;
  const [state, formAction, pending] = useActionState(action, initialState);
  const { formRef, preserveBeforeSubmit } = usePreserveFormOnError(state);
  const sectionRef = useRef<HTMLElement>(null);
  const [step, setStep] = useState<1 | 2>(1);
  const initialImageUrls = product?.imagenesUrl?.length ? product.imagenesUrl : product?.imagenUrl ? [product.imagenUrl] : [];
  const initialImageIds = product?.imagenesPublicId?.length ? product.imagenesPublicId : product?.imagenPublicId ? [product.imagenPublicId] : [];
  const [items, setItems] = useState<ImageItem[]>(() => initialImageUrls.map((url, index) => ({ kind: "saved", key: `saved-${index}`, url, publicId: initialImageIds[index] ?? "", color: product?.imagenesColor?.[index] ?? "" })));
  const keySeq = useRef(0);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const previewUrls = useRef<string[]>([]);
  const [imageStatus, setImageStatus] = useState("");
  const [imageIsUploading, setImageIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitLock = useRef(false);
  const [transitionPending, startTransition] = useTransition();
  const [colors, setColors] = useState<ColorItem[]>(() => (product?.colores ?? []).map((color) => ({ nombre: color.nombre, hex: color.hex && /^#[0-9a-f]{6}$/i.test(color.hex) ? color.hex : guessHex(color.nombre) })));
  const [newColor, setNewColor] = useState("");
  const [newHex, setNewHex] = useState(NEUTRAL_HEX);
  const [hexEdited, setHexEdited] = useState(false);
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
  const imageOk = imageStatus.includes("correctamente") || imageStatus.includes("seleccionada") || imageStatus.includes("principal");
  const savedItems = items.filter((item): item is SavedImage => item.kind === "saved");
  const infoValid = nameValid && Boolean(categoryValue) && priceValid && stockValid;

  useEffect(() => () => previewUrls.current.forEach((url) => URL.revokeObjectURL(url)), []);

  useEffect(() => {
    sectionRef.current?.scrollTo({ top: 0 });
  }, [step]);

  function goNext() {
    setTouched((current) => ({ ...current, name: true, category: true, price: true, stock: true }));
    if (infoValid) setStep(2);
  }

  function goToStep(target: 1 | 2) {
    if (target === step) return;
    if (isEditing || target < step) {
      setStep(target);
      return;
    }
    goNext();
  }

  function changeNewColorName(value: string) {
    setNewColor(value);
    setColorMessage("");
    if (!hexEdited) setNewHex(guessHex(value));
  }

  function addColor() {
    const name = newColor.trim().replace(/\s+/g, " ");
    if (!name) return;
    if (name.length > 40) {
      setColorMessage("Cada color puede tener hasta 40 caracteres.");
      return;
    }
    if (colors.some((color) => color.nombre.toLocaleLowerCase("es") === name.toLocaleLowerCase("es"))) {
      setColorMessage("Ese color ya está agregado a este producto.");
      return;
    }
    if (colors.length >= 20) {
      setColorMessage("Puedes agregar hasta 20 colores por producto.");
      return;
    }
    setColors((current) => [...current, { nombre: name, hex: newHex }]);
    setNewColor("");
    setNewHex(NEUTRAL_HEX);
    setHexEdited(false);
    setColorMessage("");
  }

  function updateColorHex(nombre: string, hex: string) {
    setColors((current) => current.map((color) => (color.nombre === nombre ? { ...color, hex } : color)));
  }

  function selectImages(files: FileList | null, color = "") {
    if (!files?.length) return;
    const incoming = Array.from(files);
    if (items.length + incoming.length > 20) {
      setImageStatus("Puedes registrar hasta 20 imágenes por producto.");
      return;
    }
    const invalid = incoming.find((file) => !file.type.startsWith("image/") || file.size > 10 * 1024 * 1024);
    if (invalid) {
      setImageStatus(!invalid.type.startsWith("image/") ? "Selecciona solo archivos de imagen." : "Cada imagen puede pesar hasta 10 MB.");
      return;
    }
    const added: NewImage[] = incoming.map((file) => {
      const preview = URL.createObjectURL(file);
      previewUrls.current.push(preview);
      keySeq.current += 1;
      return { kind: "new", key: `new-${keySeq.current}`, file, preview, color };
    });
    setItems((current) => [...current, ...added]);
    setImageStatus(`${incoming.length} imagen${incoming.length === 1 ? " seleccionada" : "es seleccionadas"}; se subirán al guardar el producto.`);
  }

  function removeImage(index: number) {
    setItems((current) => {
      const target = current[index];
      if (target?.kind === "new") URL.revokeObjectURL(target.preview);
      return current.filter((_, position) => position !== index);
    });
    setImageStatus("Imagen quitada; el cambio se aplica al guardar.");
  }

  function reorderImage(from: number, to: number) {
    if (from === to) return;
    setItems((current) => {
      if (from < 0 || from >= current.length || to < 0 || to >= current.length) return current;
      const next = [...current];
      const targetColor = current[to].color;
      const [picked] = next.splice(from, 1);
      next.splice(to, 0, { ...picked, color: targetColor });
      return next;
    });
  }

  function dropOnGroup(color: string) {
    if (dragIndex === null) return;
    setItems((current) => {
      const next = [...current];
      const [picked] = next.splice(dragIndex, 1);
      next.push({ ...picked, color });
      return next;
    });
    setDragIndex(null);
    setOverIndex(null);
  }

  function makePrimary(index: number) {
    setItems((current) => {
      if (index <= 0 || index >= current.length) return current;
      const next = [...current];
      const [picked] = next.splice(index, 1);
      next.unshift(picked);
      return next;
    });
    setImageStatus("Imagen principal actualizada; se aplica al guardar.");
  }

  function renderTile(item: ImageItem, index: number) {
    return (
      <li
        key={item.key}
        draggable
        onDragStart={(event) => { setDragIndex(index); event.dataTransfer.effectAllowed = "move"; event.dataTransfer.setData("text/plain", String(index)); }}
        onDragOver={(event) => { event.preventDefault(); if (overIndex !== index) setOverIndex(index); }}
        onDrop={(event) => { event.preventDefault(); event.stopPropagation(); if (dragIndex !== null) reorderImage(dragIndex, index); setDragIndex(null); setOverIndex(null); }}
        onDragEnd={() => { setDragIndex(null); setOverIndex(null); }}
        className={`relative size-[72px] shrink-0 cursor-grab overflow-hidden rounded-md border bg-white transition active:cursor-grabbing ${index === 0 ? "border-sage ring-1 ring-sage/30" : "border-line"} ${dragIndex === index ? "opacity-40" : ""} ${overIndex === index && dragIndex !== null && dragIndex !== index ? "ring-2 ring-sage" : ""}`}
      >
        <img draggable={false} className="size-full select-none object-contain" src={item.kind === "saved" ? item.url : item.preview} alt={`Imagen ${index + 1} del producto`} />
        {index === 0 ? (
          <span className="absolute inset-x-0 bottom-0 bg-sage text-center text-[10px] font-semibold leading-4 text-white">Principal</span>
        ) : (
          <>
            <button className="absolute left-0.5 top-0.5 grid size-5 place-items-center rounded-full border-0 bg-black/55 p-0 text-white transition-colors hover:bg-sage focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white" type="button" title="Hacer principal" aria-label={`Hacer principal la imagen ${index + 1}`} onClick={() => makePrimary(index)}>
              <Star className="size-3" strokeWidth={2.25} aria-hidden="true" />
            </button>
            {item.kind === "new" && <span className="absolute inset-x-0 bottom-0 bg-white/90 text-center text-[10px] font-semibold leading-4 text-muted">Nueva</span>}
          </>
        )}
        <button className="absolute right-0.5 top-0.5 grid size-5 place-items-center rounded-full border-0 bg-black/55 p-0 text-white transition-colors hover:bg-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white" type="button" title="Eliminar imagen" aria-label={`Eliminar imagen ${index + 1}`} onClick={() => removeImage(index)}>
          <X className="size-3" strokeWidth={2.5} aria-hidden="true" />
        </button>
      </li>
    );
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
    if (!isEditing && step === 1) {
      goNext();
      return;
    }
    if (!infoValid) {
      setTouched((current) => ({ ...current, name: true, category: true, price: true, stock: true }));
      setStep(1);
      return;
    }
    if (!(heightValid && widthValid && depthValid)) {
      setTouched((current) => ({ ...current, height: true, width: true, depth: true }));
      setStep(2);
      return;
    }
    preserveBeforeSubmit(event);
    if (submitLock.current) return;
    submitLock.current = true;
    setIsSubmitting(true);
    const form = event.currentTarget;
    const formData = new FormData(form);
    formData.delete("imagen");

    try {
      const hasNew = items.some((item) => item.kind === "new");
      if (hasNew) {
        setImageIsUploading(true);
        setImageStatus("Guardando imágenes en Cloudinary…");
      }
      const finalItems: SavedImage[] = await Promise.all(items.map(async (item) => {
        if (item.kind === "saved") return item;
        const uploaded = await uploadImage(item.file);
        return { kind: "saved" as const, key: item.key, url: uploaded.url, publicId: uploaded.publicId, color: item.color };
      }));
      const urls = finalItems.map((image) => image.url);
      const ids = finalItems.map((image) => image.publicId);
      if (hasNew) {
        items.forEach((item) => { if (item.kind === "new") URL.revokeObjectURL(item.preview); });
        setItems(finalItems);
        const imageInput = form.elements.namedItem("imagen");
        if (imageInput instanceof HTMLInputElement) imageInput.value = "";
        setImageStatus("Imágenes cargadas correctamente.");
      }
      formData.set("imagenUrl", urls[0] ?? "");
      formData.set("imagenPublicId", ids[0] ?? "");
      formData.set("imagenesUrl", JSON.stringify(urls));
      formData.set("imagenesPublicId", JSON.stringify(ids));
      formData.set("imagenesColor", JSON.stringify(finalItems.map((image) => (colors.some((color) => color.nombre === image.color) ? image.color : ""))));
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
  const stepLabel = STEPS[step - 1].label;

  return (
    <section ref={sectionRef} className={onSuccess ? "min-h-0 flex-1 overflow-y-auto" : "overflow-hidden rounded-card border border-line bg-white shadow-card"}>
      <form action={formAction} className="px-4 sm:px-5" ref={formRef} onSubmit={handleSubmit} noValidate>
      <div className={`sticky top-0 z-10 -mx-4 mb-3 bg-white px-4 sm:-mx-5 sm:px-5 ${isEditing ? "border-b border-line pt-2" : "py-3"}`}>
        {isEditing ? (
          <nav className="flex gap-1" aria-label="Secciones del producto">
            {STEPS.map((item) => {
              const active = step === item.n;
              const Icon = item.n === 1 ? Info : Images;
              const hasError = item.n === 1 ? !infoValid : !(heightValid && widthValid && depthValid);
              return (
                <button
                  key={item.n}
                  type="button"
                  onClick={() => goToStep(item.n)}
                  aria-current={active ? "page" : undefined}
                  className={`-mb-px flex min-h-10 cursor-pointer items-center gap-1.5 rounded-t-md border-0 border-b-2 border-solid px-3 py-2 text-left text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage ${active ? "border-sage bg-sage/10 text-sage-dark" : "border-transparent bg-transparent text-muted hover:bg-[#f3f4f6] hover:text-ink"}`}
                >
                  <Icon className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  {item.label}
                  {hasError && <span className="size-2 shrink-0 rounded-full bg-red-600" role="img" aria-label="Tiene campos por corregir" />}
                </button>
              );
            })}
          </nav>
        ) : (
          <ol className="m-0 flex list-none items-center gap-3 p-0" aria-label="Progreso del formulario">
            {STEPS.map((item, index) => {
              const done = step > item.n;
              const current = step === item.n;
              return (
                <li key={item.n} className={`flex items-center gap-3 ${index === 0 ? "flex-1" : ""}`} aria-current={current ? "step" : undefined}>
                  <button type="button" onClick={() => goToStep(item.n)} className="flex items-center gap-2 rounded-md border-0 bg-transparent p-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage">
                    <span className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold transition-colors ${done ? "bg-sage text-white" : current ? "bg-sage text-white ring-4 ring-sage/15" : "bg-[#e5e7eb] text-[#6b7280]"}`}>
                      {done ? <Check className="size-4" strokeWidth={2.25} aria-hidden="true" /> : item.n}
                    </span>
                    <span className={`text-[13px] font-semibold ${current || done ? "text-ink" : "text-[#8b9298]"} ${current ? "" : "max-sm:hidden"}`}>{item.label}</span>
                  </button>
                  {index === 0 && (
                    <span className="h-0.5 flex-1 overflow-hidden rounded-full bg-[#e5e7eb]" aria-hidden="true">
                      <span className={`block h-full rounded-full bg-sage transition-[width] duration-300 motion-reduce:transition-none ${step > 1 ? "w-full" : "w-0"}`} />
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </div>

        {/* Sección 1 · Información */}
        <div className={step === 1 ? "grid grid-cols-1 gap-x-3 gap-y-2.5 sm:grid-cols-3" : "hidden"}>
          <div className="grid content-start gap-1.5 sm:col-span-2">
            <label className={labelClass} htmlFor="nombre">Nombre del producto</label>
            <Input id="nombre" name="nombre" type="text" minLength={2} maxLength={120} value={nameValue} data-valid={touched.name && nameValid} onChange={(event) => setNameValue(event.target.value)} onBlur={() => setTouched((current) => ({ ...current, name: true }))} aria-invalid={touched.name && !nameValid} aria-describedby="producto-nombre-feedback" required />
            <span id="producto-nombre-feedback"><FieldFeedback touched={touched.name} valid={nameValid} invalidText={nameValue.trim() ? `Ingresa al menos ${Math.max(0, 2 - nameValue.trim().length)} caracteres más.` : "Ingresa el nombre del producto."} validText="Nombre válido." /></span>
          </div>
          <div className="grid content-start gap-1.5">
            <label className={labelClass} htmlFor="codigo">Código</label>
            <Input className="cursor-not-allowed select-none font-mono text-muted read-only:bg-[#f3f4f6]" id="codigo" name="codigo" type="text" minLength={2} maxLength={40} pattern="[A-Za-z0-9_-]+" defaultValue={product?.codigo ?? suggestedCode ?? ""} readOnly required tabIndex={-1} aria-describedby="codigo-ayuda" onCopy={(event) => event.preventDefault()} onCut={(event) => event.preventDefault()} onPaste={(event) => event.preventDefault()} />
            {!isEditing && <small className="text-xs text-muted" id="codigo-ayuda">Se confirma al guardar.</small>}
          </div>

          <div className="grid content-start gap-1.5">
            <div className="flex h-5 items-center justify-between gap-2"><label className={labelClass} htmlFor="categoriaId">Categoría</label><ProductCategoryManager categories={categories} /></div>
            <Select id="categoriaId" name="categoriaId" value={categoryValue} data-valid={touched.category && Boolean(categoryValue)} onChange={(event) => setCategoryValue(event.target.value)} onBlur={() => setTouched((current) => ({ ...current, category: true }))} aria-invalid={touched.category && !categoryValue} aria-describedby="producto-categoria-feedback" required>
              <option value="" disabled>Selecciona una categoría</option>
              {categories.map((category) => <option key={category.id} value={category.id}>{category.nombre}</option>)}
            </Select>
            <span id="producto-categoria-feedback"><FieldFeedback touched={touched.category} valid={Boolean(categoryValue)} invalidText="Selecciona una categoría." /></span>
          </div>
          <div className="grid content-start gap-1.5">
            <label className={labelClass} htmlFor="precio">Precio (S/)</label>
            <Input id="precio" name="precio" type="number" min="0.01" step="0.01" max="9999999999.99" placeholder="0.00" value={priceValue} data-valid={touched.price && priceValid} onChange={(event) => setPriceValue(event.target.value)} onBlur={() => setTouched((current) => ({ ...current, price: true }))} aria-invalid={touched.price && !priceValid} aria-describedby="producto-precio-feedback" required />
            <span id="producto-precio-feedback"><FieldFeedback touched={touched.price} valid={priceValid} invalidText="Ingresa un precio mayor que cero, con hasta 2 decimales." /></span>
          </div>
          <div className="grid content-start gap-1.5">
            <label className={labelClass} htmlFor="stock">Stock <span className="text-xs font-normal text-muted">unidades</span></label>
            <Input className="read-only:cursor-not-allowed read-only:bg-[#f3f4f6]" id="stock" name="stock" type="number" min="0" max="99999999" step="1" value={stockValue} data-valid={touched.stock && stockValid} onChange={(event) => setStockValue(event.target.value)} onBlur={() => setTouched((current) => ({ ...current, stock: true }))} aria-invalid={touched.stock && !stockValid} aria-describedby="producto-stock-feedback" readOnly={isEditing} required />
            <small className="text-xs leading-4 text-muted">{isEditing ? "Se modifica desde Inventario." : "Con colores, se asigna al primero."}</small>
            <span id="producto-stock-feedback"><FieldFeedback touched={touched.stock} valid={stockValid} invalidText="Ingresa un entero de 0 a 99,999,999." /></span>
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
        </div>

        {/* Sección 2 · Medidas, colores e imágenes */}
        <div className={step === 2 ? "grid gap-3" : "hidden"}>
          <div className="grid grid-cols-3 gap-2.5">
            <div className="grid content-start gap-1">
              <label className={labelClass} htmlFor="alto">Alto (cm)</label>
              <Input id="alto" name="alto" type="number" min="0.01" step="0.01" max="999999.99" placeholder="—" value={heightValue} data-valid={touched.height && heightValid && Boolean(heightValue)} onChange={(event) => setHeightValue(event.target.value)} onBlur={() => setTouched((current) => ({ ...current, height: true }))} aria-invalid={touched.height && !heightValid} aria-describedby="producto-alto-feedback" />
              <span id="producto-alto-feedback"><FieldFeedback touched={touched.height} valid={heightValid} invalidText="Debe ser mayor que cero o vacío." /></span>
            </div>
            <div className="grid content-start gap-1">
              <label className={labelClass} htmlFor="ancho">Ancho (cm)</label>
              <Input id="ancho" name="ancho" type="number" min="0.01" step="0.01" max="999999.99" placeholder="—" value={widthValue} data-valid={touched.width && widthValid && Boolean(widthValue)} onChange={(event) => setWidthValue(event.target.value)} onBlur={() => setTouched((current) => ({ ...current, width: true }))} aria-invalid={touched.width && !widthValid} aria-describedby="producto-ancho-feedback" />
              <span id="producto-ancho-feedback"><FieldFeedback touched={touched.width} valid={widthValid} invalidText="Debe ser mayor que cero o vacío." /></span>
            </div>
            <div className="grid content-start gap-1">
              <label className={labelClass} htmlFor="profundidad">Fondo (cm)</label>
              <Input id="profundidad" name="profundidad" type="number" min="0.01" step="0.01" max="999999.99" placeholder="—" value={depthValue} data-valid={touched.depth && depthValid && Boolean(depthValue)} onChange={(event) => setDepthValue(event.target.value)} onBlur={() => setTouched((current) => ({ ...current, depth: true }))} aria-invalid={touched.depth && !depthValid} aria-describedby="producto-fondo-feedback" />
              <span id="producto-fondo-feedback"><FieldFeedback touched={touched.depth} valid={depthValid} invalidText="Debe ser mayor que cero o vacío." /></span>
            </div>
          </div>

          <div className="rounded-lg border border-line bg-white">
            <input id="colores" name="colores" type="hidden" value={colors.map((color) => color.nombre).join("\n")} />
            <input name="coloresHex" type="hidden" value={JSON.stringify(colors)} />
            <input type="hidden" name="imagenUrl" value={savedItems[0]?.url ?? ""} />
            <input type="hidden" name="imagenPublicId" value={savedItems[0]?.publicId ?? ""} />
            <input type="hidden" name="imagenesUrl" value={JSON.stringify(savedItems.map((image) => image.url))} />
            <input type="hidden" name="imagenesPublicId" value={JSON.stringify(savedItems.map((image) => image.publicId))} />

            <div className="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2">
              <span className="flex shrink-0 items-center gap-2">
                <span className={labelClass}>Colores y fotos</span>
                <span className="rounded-full bg-[#f3f4f6] px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[#6b7280]" title="Colores · Fotos">{colors.length}/20 · {items.length}/20</span>
              </span>
              <div className="ml-auto flex min-w-[15rem] flex-1 items-center gap-1.5 sm:max-w-md">
                <input className={`${colorInput} size-9 shrink-0 rounded-lg`} type="color" value={newHex} aria-label="Ajustar tono del color" title={`Tono ${newHex}`} onChange={(event) => { setNewHex(event.target.value); setHexEdited(true); }} />
                <Input className="min-w-0 flex-1" style={{ height: "2.25rem" }} id="nuevo-color" type="text" value={newColor} maxLength={40} placeholder="Nuevo color, ej. Fossil" aria-label="Nombre del color" onChange={(event) => changeNewColorName(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); addColor(); } }} />
                <button className="inline-flex h-9 shrink-0 items-center rounded-lg border border-[#d5dae0] bg-white px-3 text-xs font-semibold text-ink transition-colors hover:bg-[#f3f4f6] disabled:opacity-50" type="button" onClick={addColor} disabled={!newColor.trim() || colors.length >= 20}>Agregar</button>
              </div>
            </div>
            {colorMessage && <small className="block px-3 pt-1.5 text-xs font-medium text-red-600" role="status">{colorMessage}</small>}
            {imageStatus && <small className={`block px-3 pt-1.5 text-xs ${imageOk ? "text-green-700" : imageStatus.startsWith("Guardando") || imageStatus.includes("quitada") ? "text-muted" : "text-red-600"}`} role="status">{imageStatus}</small>}

            <div className="divide-y divide-line">
              {[...colors.map((color) => ({ key: color.nombre, label: color.nombre, hex: color.hex, removable: true })), { key: "", label: colors.length ? "Sin color asignado" : "Fotos del producto", hex: "", removable: false }].map((group) => {
                const entries = items.map((item, index) => ({ item, index })).filter(({ item }) => (colors.some((color) => color.nombre === item.color) ? item.color : "") === group.key);
                if (!group.key && colors.length > 0 && entries.length === 0) return null;
                return (
                  <div key={group.key || "general"} className="flex items-center gap-2 px-3 py-1.5" onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); dropOnGroup(group.key); }}>
                    <span className="flex w-32 shrink-0 items-center gap-2">
                      {group.hex
                        ? <input className={`${colorInput} size-6 shrink-0 rounded-md`} type="color" value={group.hex} aria-label={`Ajustar tono de ${group.label}`} title={`${group.label} · ${group.hex}`} onChange={(event) => updateColorHex(group.key, event.target.value)} />
                        : null}
                      <span className="min-w-0 break-words text-[13px] font-semibold leading-tight text-ink">{group.label}</span>
                    </span>

                    <ul className="m-0 flex min-w-0 flex-1 list-none flex-wrap items-center gap-1.5 p-0" aria-label={`Fotos de ${group.label}`}>
                      {entries.map(({ item, index }) => renderTile(item, index))}
                      <li>
                        <label title={`Agregar fotos a ${group.label}`} className={`flex cursor-pointer items-center justify-center gap-1 rounded-md border border-dashed border-[#c4cad1] bg-white text-xs font-semibold text-ink transition-colors hover:border-sage hover:bg-[#f3f4f6] focus-within:ring-2 focus-within:ring-sage ${entries.length ? "size-[72px]" : "h-8 px-2.5"}`}>
                          <ImagePlus className={`text-sage ${entries.length ? "size-5" : "size-3.5"}`} strokeWidth={1.75} aria-hidden="true" />
                          {entries.length === 0 && "Fotos"}
                          <input className="sr-only" type="file" accept="image/*" multiple aria-label={`Agregar fotos a ${group.label}`} disabled={imageIsUploading || pending || transitionPending} onChange={(event) => { selectImages(event.target.files, group.key); event.target.value = ""; }} />
                        </label>
                      </li>
                    </ul>

                    {group.removable && (
                      <button className="grid size-7 shrink-0 place-items-center rounded-md border-0 bg-transparent text-[#8b9298] transition-colors hover:bg-red-50 hover:text-red-600" type="button" onClick={() => setColors((current) => current.filter((item) => item.nombre !== group.key))} aria-label={`Quitar color ${group.label}`} title="Quitar color">
                        <X className="size-4" strokeWidth={2} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
            <p className="m-0 border-t border-line px-3 py-1.5 text-[11px] text-muted">Arrastra una foto para ordenarla o pasarla a otro color · ★ la hace principal · el stock por color se registra en Inventario.{isEditing && " Un color con stock no se puede quitar."}</p>
          </div>
        </div>

        {onSuccess ? <ToastMessage state={state.status === "error" ? state : { status: "idle", message: "" }} /> : <ToastRedirect state={state} href="/productos" />}
        {!onSuccess && state.status === "success" && (
          <Link className="mt-3 inline-flex text-sm font-semibold text-sage underline-offset-4 hover:underline" href="/productos">Volver a la lista de productos</Link>
        )}

        <div className="sticky bottom-0 -mx-4 mt-4 flex flex-col-reverse justify-end gap-2 border-t border-line bg-white px-4 py-3 sm:-mx-5 sm:flex-row sm:items-center sm:px-5">
          {onCancel ? (
            <button key="cancel" className={btnGhost} type="button" onClick={onCancel}>Cancelar</button>
          ) : (
            <Link key="cancel" className={btnGhost} href="/productos">Cancelar</Link>
          )}
          {!isEditing && step === 2 && (
            <button key="back" className={btnGhost} type="button" onClick={() => setStep(1)}><ArrowLeft className="size-4" strokeWidth={1.75} aria-hidden="true" /> Atrás</button>
          )}
          {!isEditing && step === 1 ? (
            <button key="next" className={btnPrimary} type="button" onClick={goNext}>Siguiente <ArrowRight className="size-4" strokeWidth={1.75} aria-hidden="true" /></button>
          ) : (
            <SuccessMorphButton
              key="submit"
              label={isEditing ? "Guardar cambios" : "Registrar producto"}
              pendingLabel={imageIsUploading ? "Guardando imágenes…" : "Guardando…"}
              success={state.status === "success" && Boolean(onSuccess)}
              pending={busy}
              disabled={imageIsUploading}
              onSuccessComplete={() => onSuccess?.(state.message)}
              width={isEditing ? 190 : 220}
              Icon={PackagePlus}
            />
          )}
        </div>
      </form>
    </section>
  );
}
