"use client";

import { ActionDialog } from "@/components/action-dialog";
import { useState } from "react";
import { ProductForm, type ProductFormValues } from "@/components/product-form";
import { type ProductCategoryOption } from "@/components/product-category-manager";

type ProductViewValues = Omit<ProductFormValues, "id"> & { id: string; categoria: string };

function ProductDetails({ product }: { product: ProductViewValues }) {
  const [imageIndex, setImageIndex] = useState(0);
  const images = product.imagenesUrl?.length ? product.imagenesUrl : product.imagenUrl ? [product.imagenUrl] : [];
  const dimensions = [
    ["Ancho", product.ancho],
    ["Alto", product.alto],
    ["Fondo", product.profundidad],
  ];

  return (
    <article className="product-detail-card product-view-modal-card overflow-hidden rounded-xl border border-stone-200 bg-white">
      <div className="product-detail-main grid grid-cols-1 gap-5 p-4 sm:p-6 lg:grid-cols-[minmax(220px,.8fr)_minmax(0,1.2fr)]">
        <div className="product-detail-image relative grid min-h-64 place-items-center overflow-hidden rounded-lg border border-stone-200 bg-stone-50 text-sm text-muted">
          {images.length ? <>
            <img className="block max-h-[370px] w-full object-contain" src={images[imageIndex] ?? images[0]} alt={`${product.nombre}, imagen ${imageIndex + 1} de ${images.length}`} />
            {images.length > 1 && <>
              <button type="button" className="absolute left-3 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full border border-stone-200 bg-white/95 text-lg text-stone-700 shadow hover:bg-white" aria-label="Imagen anterior" onClick={() => setImageIndex((current) => (current - 1 + images.length) % images.length)}>‹</button>
              <button type="button" className="absolute right-3 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full border border-stone-200 bg-white/95 text-lg text-stone-700 shadow hover:bg-white" aria-label="Imagen siguiente" onClick={() => setImageIndex((current) => (current + 1) % images.length)}>›</button>
              <div className="absolute inset-x-0 bottom-2 flex items-center justify-center gap-1.5" aria-label={`Imagen ${imageIndex + 1} de ${images.length}`}>
                {images.map((url, index) => <button key={`${url}-${index}`} type="button" className={`size-2.5 rounded-full border border-white shadow ${imageIndex === index ? "bg-sage" : "bg-white/80"}`} aria-label={`Mostrar imagen ${index + 1}`} aria-current={imageIndex === index} onClick={() => setImageIndex(index)} />)}
              </div>
            </>}
          </> : <span>Sin imagen registrada</span>}
        </div>
        <dl className="product-detail-facts m-0 grid grid-cols-1 content-start gap-2 sm:grid-cols-2">
          <div className="min-w-0 rounded-lg border border-stone-200 bg-stone-50/70 p-3"><dt className="mb-1.5 text-xs text-muted">Código</dt><dd className="m-0 break-words text-sm font-semibold text-ink">{product.codigo}</dd></div>
          <div className="min-w-0 rounded-lg border border-stone-200 bg-stone-50/70 p-3"><dt className="mb-1.5 text-xs text-muted">Categoría</dt><dd className="m-0 break-words text-sm font-semibold text-ink">{product.categoria}</dd></div>
          <div className="min-w-0 rounded-lg border border-stone-200 bg-stone-50/70 p-3"><dt className="mb-1.5 text-xs text-muted">Stock disponible</dt><dd className="m-0 break-words text-sm font-semibold text-ink">{product.stock} unidades</dd></div>
          {dimensions.map(([label, value]) => <div className="min-w-0 rounded-lg border border-stone-200 bg-stone-50/70 p-3" key={label}><dt className="mb-1.5 text-xs text-muted">{label} (cm)</dt><dd className="m-0 break-words text-sm font-semibold text-ink">{value ? `${value} cm` : "Sin registrar"}</dd></div>)}
        </dl>
      </div>
      <div className="product-detail-sections grid grid-cols-1 gap-3 px-4 pb-4 sm:grid-cols-2 sm:px-6 sm:pb-6">
        <section className="min-w-0 rounded-lg border border-stone-200 p-4"><h3 className="mb-2 text-sm font-semibold text-ink">Descripción</h3><p className="m-0 whitespace-pre-wrap break-words text-sm leading-6 text-stone-600">{product.descripcion || "Sin descripción registrada."}</p></section>
        <section className="min-w-0 rounded-lg border border-stone-200 p-4"><h3 className="mb-2 text-sm font-semibold text-ink">Características</h3><p className="m-0 whitespace-pre-wrap break-words text-sm leading-6 text-stone-600">{product.caracteristicas || "Sin características registradas."}</p></section>
        <section className="product-view-colors min-w-0 rounded-lg border border-stone-200 p-4 sm:col-span-2"><h3 className="mb-2 text-sm font-semibold text-ink">Colores</h3>{product.colores.length ? <div className="product-color-list flex max-w-full flex-wrap gap-2">{product.colores.map((color) => <span className="product-color-chip rounded-full border border-stone-200 bg-stone-50 px-3 py-1 text-xs font-medium text-stone-700" key={color.nombre}>{color.nombre}</span>)}</div> : <p className="m-0 text-sm text-muted">Sin colores registrados.</p>}</section>
      </div>
    </article>
  );
}

export function ProductViewDialog({ product, categories, isAdmin, onDelete }: { product: ProductViewValues; categories: ProductCategoryOption[]; isAdmin: boolean; onDelete: (product: ProductViewValues) => void }) {
  const [showPrice, setShowPrice] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  return (
    <ActionDialog
      trigger={<><span className="product-catalog-image grid aspect-[1.28] w-full place-items-center overflow-hidden bg-gradient-to-br from-[#f8f4ec] to-[#e9e2d7] text-4xl font-serif text-[#8a6a4b]"><span className="contents">{product.imagenUrl ? <img className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.035]" src={product.imagenUrl} alt="" /> : <span aria-hidden="true">M</span>}</span></span><span className="product-catalog-card-info grid min-w-0 gap-2 p-4"><span className="product-catalog-category truncate text-[10px] font-bold uppercase tracking-wider text-stone-500">{product.categoria}</span><strong className="product-catalog-name line-clamp-2 min-h-10 text-sm font-semibold leading-snug text-ink">{product.nombre}</strong><span className="product-catalog-code font-mono text-[10px] text-stone-500">{product.codigo}</span><span className="product-catalog-card-footer mt-1 flex items-center justify-between gap-2 border-t border-stone-100 pt-3"><strong className="whitespace-nowrap text-sm font-bold text-sage">S/ {product.precio}</strong><span className={`product-catalog-stock rounded-full px-2.5 py-1 text-[10px] font-semibold ${product.stock <= 0 ? "bg-red-50 text-red-700" : "bg-sage/10 text-sage"}`}>{product.stock} {product.stock === 1 ? "disponible" : "disponibles"}</span></span></span></>}
      triggerClass="product-catalog-card-trigger group grid w-full min-w-0 grid-cols-1 overflow-hidden rounded-xl border border-stone-200 bg-white text-left text-ink shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-sage/40 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2"
      eyebrow="Ficha del producto"
      title={isEditing ? "Editar producto" : product.nombre}
      description={isEditing ? "Actualiza la información del producto y guarda los cambios." : "Información completa del producto en el catálogo."}
      size="wide"
      onOpenChange={(open) => { if (!open) setIsEditing(false); }}
      headerAction={(dialogActions) => isEditing ? null : <>
        <button className="product-detail-price product-detail-price-toggle inline-flex min-h-9 items-center justify-center rounded-lg border border-stone-200 bg-white px-3 text-sm font-semibold text-sage transition hover:bg-stone-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage" type="button" onClick={() => setShowPrice((visible) => !visible)} aria-label={showPrice ? "Ocultar precio" : "Mostrar precio"} aria-pressed={showPrice} title={showPrice ? "Ocultar precio" : "Mostrar precio"}>
          {showPrice ? `S/ ${product.precio}` : <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8" /><path d="M9.9 5.2A10.7 10.7 0 0 1 12 5c5.2 0 9 4.5 10 7-.4 1-1.3 2.3-2.5 3.5M6.2 6.2C3.9 7.6 2.5 9.8 2 12c1 2.5 4.8 7 10 7 1.4 0 2.7-.3 3.9-.9" /></svg>}
        </button>
        {isAdmin && <details className="product-card-menu product-detail-action-menu relative top-auto right-auto shrink-0" onClick={(event) => {
          const target = event.target;
          if (target instanceof Element && target.closest(".product-card-menu-item")) event.currentTarget.open = false;
        }}>
          <summary className="grid size-9 cursor-pointer list-none place-items-center rounded-lg border border-stone-200 bg-white text-xl text-stone-600 hover:bg-stone-50" aria-label={`Más acciones para ${product.nombre}`} title="Más acciones"><span aria-hidden="true">⋮</span></summary>
          <div className="product-card-menu-options product-detail-menu-options absolute right-0 top-11 z-30 grid min-w-36 gap-1 rounded-lg border border-stone-200 bg-white p-1.5 shadow-xl" role="menu">
            <button className="product-card-menu-item inline-flex min-h-9 items-center rounded-md px-3 text-left text-sm text-stone-700 hover:bg-stone-100" type="button" role="menuitem" onClick={() => setIsEditing(true)}>Editar</button>
            <button className="product-card-menu-item is-danger inline-flex min-h-9 items-center rounded-md px-3 text-left text-sm text-red-700 hover:bg-red-50" type="button" role="menuitem" onClick={() => { dialogActions.close(); onDelete(product); }}>Eliminar</button>
          </div>
        </details>}
      </>}
    >
      {({ close, success }) => isEditing
        ? <ProductForm key={`edit-${product.id}`} product={product} categories={categories} onSuccess={success} onCancel={() => setIsEditing(false)} />
        : <ProductDetails product={product} />}
    </ActionDialog>
  );
}
