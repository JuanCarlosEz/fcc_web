"use client";

import { ActionDialog } from "@/components/action-dialog";
import { useState } from "react";
import { Armchair, ChevronLeft, ChevronRight, EllipsisVertical, Eye, EyeOff, Pencil, Trash2 } from "lucide-react";
import { ProductForm, type ProductFormValues } from "@/components/product-form";
import { type ProductCategoryOption } from "@/components/product-category-manager";

type ProductViewValues = Omit<ProductFormValues, "id"> & { id: string; categoria: string };

function ProductDetails({ product }: { product: ProductViewValues }) {
  const [imageIndex, setImageIndex] = useState(0);
  const images = product.imagenesUrl?.length ? product.imagenesUrl : product.imagenUrl ? [product.imagenUrl] : [];
  const measure = (value: string | null) => (value ? `${value} cm` : "Sin registrar");
  const facts: [string, string][] = [
    ["Código", product.codigo],
    ["Categoría", product.categoria],
    ["Stock", `${product.stock} unidades`],
    ["Ancho", measure(product.ancho)],
    ["Alto", measure(product.alto)],
    ["Fondo", measure(product.profundidad)],
  ];
  const arrow = "absolute top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full border border-line bg-ivory/95 text-ink shadow-sm transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage";

  return (
    <div className="grid gap-3 p-4 sm:p-5">
      <div className="grid gap-3 md:grid-cols-[minmax(200px,.85fr)_minmax(0,1.15fr)]">
        <div className="relative grid min-h-56 place-items-center overflow-hidden rounded-xl border border-line bg-fresno text-sm text-muted">
          {images.length ? <>
            <img className="block max-h-[320px] w-full object-contain" src={images[imageIndex] ?? images[0]} alt={`${product.nombre}, imagen ${imageIndex + 1} de ${images.length}`} />
            {images.length > 1 && <>
              <button type="button" className={`${arrow} left-2`} aria-label="Imagen anterior" onClick={() => setImageIndex((current) => (current - 1 + images.length) % images.length)}><ChevronLeft className="size-4" strokeWidth={2} aria-hidden="true" /></button>
              <button type="button" className={`${arrow} right-2`} aria-label="Imagen siguiente" onClick={() => setImageIndex((current) => (current + 1) % images.length)}><ChevronRight className="size-4" strokeWidth={2} aria-hidden="true" /></button>
              <div className="absolute inset-x-0 bottom-2 flex items-center justify-center gap-1.5">
                {images.map((url, index) => <button key={`${url}-${index}`} type="button" className={`size-2 rounded-full border border-white shadow ${imageIndex === index ? "bg-sage" : "bg-white/80"}`} aria-label={`Mostrar imagen ${index + 1}`} aria-current={imageIndex === index} onClick={() => setImageIndex(index)} />)}
              </div>
            </>}
          </> : <span className="inline-flex items-center gap-2"><Armchair className="size-4" strokeWidth={1.75} aria-hidden="true" /> Sin imagen registrada</span>}
        </div>
        <dl className="m-0 grid grid-cols-2 content-start gap-2">
          {facts.map(([label, value]) => (
            <div className="min-w-0 rounded-xl bg-fresno px-3 py-2" key={label}>
              <dt className="text-[11px] font-semibold uppercase tracking-[.08em] text-muted">{label}</dt>
              <dd className="m-0 mt-0.5 break-words text-[13px] font-semibold text-ink">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <section className="min-w-0 rounded-xl border border-line p-3"><h3 className="m-0 mb-1 text-[13px] font-semibold text-ink">Descripción</h3><p className="m-0 whitespace-pre-wrap break-words text-[13px] leading-5 text-ink/75">{product.descripcion || "Sin descripción registrada."}</p></section>
        <section className="min-w-0 rounded-xl border border-line p-3"><h3 className="m-0 mb-1 text-[13px] font-semibold text-ink">Características</h3><p className="m-0 whitespace-pre-wrap break-words text-[13px] leading-5 text-ink/75">{product.caracteristicas || "Sin características registradas."}</p></section>
        <section className="min-w-0 rounded-xl border border-line p-3 sm:col-span-2"><h3 className="m-0 mb-1.5 text-[13px] font-semibold text-ink">Colores</h3>{product.colores.length ? <div className="flex flex-wrap gap-1.5">{product.colores.map((color) => <span className="rounded-full bg-oak/25 px-2.5 py-0.5 text-xs font-semibold text-walnut" key={color.nombre}>{color.nombre}</span>)}</div> : <p className="m-0 text-[13px] text-muted">Sin colores registrados.</p>}</section>
      </div>
    </div>
  );
}

export function ProductViewDialog({ product, categories, isAdmin, onDelete }: { product: ProductViewValues; categories: ProductCategoryOption[]; isAdmin: boolean; onDelete: (product: ProductViewValues) => void }) {
  const [showPrice, setShowPrice] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const soldOut = product.stock <= 0;
  const menuItem = "inline-flex min-h-9 w-full items-center gap-2 rounded-lg border-0 bg-transparent px-3 text-left text-[13px] font-medium transition-colors";

  return (
    <ActionDialog
      trigger={<>
        <span className="grid aspect-[4/3] w-full place-items-center overflow-hidden bg-fresno">
          {product.imagenUrl ? <img className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.04]" src={product.imagenUrl} alt="" /> : <Armchair className="size-8 text-oak" strokeWidth={1.5} aria-hidden="true" />}
        </span>
        <span className="grid min-w-0 gap-1 p-3">
          <span className="flex items-center justify-between gap-2">
            <span className="truncate text-[11px] font-semibold uppercase tracking-[.08em] text-muted">{product.categoria}</span>
            <span className="shrink-0 font-mono text-[11px] text-muted">{product.codigo}</span>
          </span>
          <strong className="line-clamp-2 min-h-[2.5rem] text-[13px] font-semibold leading-snug text-ink">{product.nombre}</strong>
          <span className="mt-1 flex items-center justify-between gap-2 border-t border-line/70 pt-2">
            <strong className="whitespace-nowrap text-sm font-semibold tabular-nums text-ink">S/ {product.precio}</strong>
            <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${soldOut ? "bg-mahogany/10 text-mahogany" : "bg-olive/10 text-olive"}`}>{soldOut ? "Agotado" : `${product.stock} disp.`}</span>
          </span>
        </span>
      </>}
      triggerClass="group grid w-full min-w-0 grid-cols-1 overflow-hidden rounded-card border border-line bg-ivory p-0 text-left text-ink shadow-card transition duration-200 hover:border-sage/40 hover:shadow-[0_8px_24px_rgba(28,36,40,.1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2"
      eyebrow="Ficha del producto"
      title={isEditing ? "Editar producto" : product.nombre}
      description={isEditing ? "Actualiza la información del producto y guarda los cambios." : "Información completa del producto en el catálogo."}
      size="wide"
      onOpenChange={(open) => { if (!open) setIsEditing(false); }}
      headerAction={(dialogActions) => isEditing ? null : <>
        <button className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-line bg-ivory px-3 text-[13px] font-semibold text-sage transition-colors hover:bg-fresno focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage" type="button" onClick={() => setShowPrice((visible) => !visible)} aria-label={showPrice ? "Ocultar precio" : "Mostrar precio"} aria-pressed={showPrice} title={showPrice ? "Ocultar precio" : "Mostrar precio"}>
          {showPrice ? <>S/ {product.precio}</> : <EyeOff className="size-4" strokeWidth={1.75} aria-hidden="true" />}
          {showPrice && <Eye className="size-3.5 text-muted" strokeWidth={1.75} aria-hidden="true" />}
        </button>
        {isAdmin && <details className="relative shrink-0" onClick={(event) => {
          const target = event.target;
          if (target instanceof Element && target.closest("[data-menu-item]")) event.currentTarget.open = false;
        }}>
          <summary className="grid size-9 cursor-pointer list-none place-items-center rounded-lg border border-line bg-ivory text-muted transition-colors hover:bg-fresno hover:text-ink" aria-label={`Más acciones para ${product.nombre}`} title="Más acciones"><EllipsisVertical className="size-[18px]" strokeWidth={1.75} aria-hidden="true" /></summary>
          <div className="absolute right-0 top-11 z-30 grid min-w-40 gap-0.5 rounded-xl border border-line bg-ivory p-1.5 shadow-[0_18px_50px_rgba(28,36,40,.18)]" role="menu">
            <button className={`${menuItem} text-ink hover:bg-fresno`} data-menu-item type="button" role="menuitem" onClick={() => setIsEditing(true)}><Pencil className="size-4 text-muted" strokeWidth={1.75} aria-hidden="true" /> Editar</button>
            <button className={`${menuItem} text-mahogany hover:bg-mahogany/10`} data-menu-item type="button" role="menuitem" onClick={() => { dialogActions.close(); onDelete(product); }}><Trash2 className="size-4" strokeWidth={1.75} aria-hidden="true" /> Eliminar</button>
          </div>
        </details>}
      </>}
    >
      {({ success }) => isEditing
        ? <ProductForm key={`edit-${product.id}`} product={product} categories={categories} onSuccess={success} onCancel={() => setIsEditing(false)} />
        : <ProductDetails product={product} />}
    </ActionDialog>
  );
}