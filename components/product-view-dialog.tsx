"use client";

import { ActionDialog } from "@/components/action-dialog";
import { useEffect, useRef, useState } from "react";
import { Armchair, EllipsisVertical, Pencil, Trash2 } from "lucide-react";
import { ProductEditDialog } from "@/components/product-form-dialog";
import { type ProductFormValues } from "@/components/product-form";
import { type ProductCategoryOption } from "@/components/product-category-manager";
import { colorSwatch } from "@/lib/color-swatch";

type ProductViewValues = Omit<ProductFormValues, "id"> & { id: string; categoria: string };

function StockPill({ stock }: { stock: number }) {
  if (stock <= 0) return <span className="whitespace-nowrap text-xs font-medium text-mahogany">Agotado</span>;
  if (stock <= 5) return <span className="whitespace-nowrap text-xs font-medium text-[#6b7280]">Stock bajo <b className="font-semibold text-mahogany">({stock})</b></span>;
  return <span className="whitespace-nowrap text-xs font-medium text-[#6b7280]">Disponible <b className="font-semibold text-olive">({stock})</b></span>;
}

function ProductDetails({ product }: { product: ProductViewValues }) {
  const [imageIndex, setImageIndex] = useState(0);
  const [colorIndex, setColorIndex] = useState(0);
  const images = product.imagenesUrl?.length ? product.imagenesUrl : product.imagenUrl ? [product.imagenUrl] : [];
  const measure = (value: string | null) => (value ? `${value} cm` : "—");
  const dims: [string, string][] = [["Ancho", measure(product.ancho)], ["Alto", measure(product.alto)], ["Fondo", measure(product.profundidad)]];
  const selectedColor = product.colores[colorIndex]?.nombre;

  return (
    <div className="grid gap-4 p-4 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] md:p-5">
      <div className="flex min-w-0 flex-col-reverse gap-2 md:flex-row">
        {images.length > 1 && (
          <div className="flex gap-2 overflow-auto md:max-h-[22rem] md:w-16 md:shrink-0 md:flex-col" aria-label="Miniaturas">
            {images.map((url, index) => (
              <button key={`${url}-${index}`} type="button" onClick={() => setImageIndex(index)} aria-label={`Ver imagen ${index + 1}`} aria-current={imageIndex === index}
                className={`size-16 shrink-0 overflow-hidden rounded-lg border bg-[#f3f4f6] p-0 transition-colors ${imageIndex === index ? "border-sage ring-2 ring-sage/25" : "border-line hover:border-[#bfc6ce]"}`}>
                <img className="size-full object-cover" src={url} alt="" />
              </button>
            ))}
          </div>
        )}
        <div className="grid min-h-64 min-w-0 flex-1 place-items-center overflow-hidden rounded-lg border border-line bg-[#f3f4f6] md:min-h-[22rem]">
          {images.length
            ? <img className="size-full max-h-[22rem] object-contain" src={images[imageIndex] ?? images[0]} alt={`${product.nombre}, imagen ${imageIndex + 1} de ${images.length}`} />
            : <span className="inline-flex items-center gap-2 text-sm text-muted"><Armchair className="size-4" strokeWidth={1.75} aria-hidden="true" /> Sin imagen</span>}
        </div>
      </div>

      <div className="grid min-w-0 content-start gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-[#e6eef2] px-2 py-0.5 text-[11px] font-semibold text-sage">{product.categoria}</span>
          <span className="font-mono text-[11px] text-muted">{product.codigo}</span>
        </div>

        <div className="flex items-end justify-between gap-3 border-b border-line pb-3">
          <p className="m-0 text-2xl font-semibold leading-none tracking-tight text-ink tabular-nums">S/ {product.precio}</p>
          <StockPill stock={product.stock} />
        </div>

        <div className="grid gap-1.5">
          <p className="m-0 text-xs font-semibold text-ink/80">Colores{selectedColor && <span className="font-normal text-muted"> · {selectedColor}</span>}</p>
          {product.colores.length ? (
            <div className="flex flex-wrap gap-2">
              {product.colores.map((color, index) => (
                <button key={color.nombre} type="button" title={color.nombre} aria-label={color.nombre} aria-pressed={colorIndex === index} onClick={() => setColorIndex(index)}
                  className={`size-8 rounded-lg border p-0 transition-all ${colorIndex === index ? "border-sage ring-2 ring-sage/25 ring-offset-2" : "border-[#d5dae0] hover:border-[#9aa3ad]"}`}
                  style={colorSwatch(color.nombre)} />
              ))}
            </div>
          ) : <p className="m-0 text-xs text-muted">Sin colores registrados.</p>}
        </div>

        <dl className="m-0 grid grid-cols-3 gap-2">
          {dims.map(([label, value]) => (
            <div className="rounded-lg bg-[#f8f9fa] px-3 py-2" key={label}>
              <dt className="text-[11px] font-semibold uppercase tracking-[.08em] text-muted">{label}</dt>
              <dd className="m-0 mt-0.5 text-[13px] font-semibold text-ink tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>

        <div className="grid gap-2.5 text-[13px] leading-5">
          <section><h3 className="m-0 mb-0.5 text-xs font-semibold text-ink/80">Descripción</h3><p className="m-0 whitespace-pre-wrap break-words text-ink/70">{product.descripcion || "Sin descripción registrada."}</p></section>
          <section><h3 className="m-0 mb-0.5 text-xs font-semibold text-ink/80">Características</h3><p className="m-0 whitespace-pre-wrap break-words text-ink/70">{product.caracteristicas || "Sin características registradas."}</p></section>
        </div>
      </div>
    </div>
  );
}

export function ProductViewDialog({ product, categories, isAdmin, onDelete }: { product: ProductViewValues; categories: ProductCategoryOption[]; isAdmin: boolean; onDelete: (product: ProductViewValues) => void }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const editRef = useRef<HTMLDivElement>(null);
  const menuItem = "flex min-h-9 w-full items-center gap-2 rounded-md border-0 bg-transparent px-3 text-left text-[13px] font-medium transition-colors";

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (event: PointerEvent) => { if (menuRef.current && !menuRef.current.contains(event.target as Node)) setMenuOpen(false); };
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setMenuOpen(false); };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", onDown); document.removeEventListener("keydown", onKey); };
  }, [menuOpen]);

  return (
    <div className="group relative min-w-0 rounded-card border border-line bg-white shadow-card transition-shadow hover:shadow-[0_8px_24px_rgba(16,24,40,.1)]">
      <ActionDialog
        trigger={<>
          <span className="relative grid aspect-[4/3] w-full place-items-center overflow-hidden bg-[#f3f4f6]">
            {product.imagenUrl ? <img className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" src={product.imagenUrl} alt="" /> : <Armchair className="size-8 text-[#b8c0c8]" strokeWidth={1.5} aria-hidden="true" />}
            <span className="absolute left-2 top-2 max-w-[70%] truncate rounded-md bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-ink/80 shadow-sm">{product.categoria}</span>
          </span>
          <span className="grid min-w-0 gap-1 px-3 pb-3 pt-2.5">
            <strong className="truncate text-[13px] font-semibold text-ink">{product.nombre}</strong>
            <span className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-medium tabular-nums text-ink/80">S/ {product.precio}</span>
              <StockPill stock={product.stock} />
            </span>
          </span>
        </>}
        triggerClass="grid w-full min-w-0 grid-cols-1 overflow-hidden rounded-card border-0 bg-transparent p-0 text-left text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage"
        eyebrow=""
        title={product.nombre}
        description={`${product.categoria} · ${product.codigo}`}
        size="wide"
        headerAction={() => null}
      >
        {() => <ProductDetails product={product} />}
      </ActionDialog>

      {isAdmin && (
        <>
          <div ref={menuRef} className="absolute right-2 top-2 z-10">
            <button type="button" className="grid size-8 place-items-center rounded-lg border-0 bg-white/90 text-[#4b5259] shadow-sm backdrop-blur transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage" aria-haspopup="menu" aria-expanded={menuOpen} aria-label={`Más acciones para ${product.nombre}`} onClick={() => setMenuOpen((value) => !value)}>
              <EllipsisVertical className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
            </button>
            {menuOpen && (
              <div className="absolute right-0 top-9 grid min-w-36 gap-0.5 rounded-lg border border-line bg-white p-1 shadow-[0_12px_32px_rgba(16,24,40,.14)]" role="menu">
                <button className={`${menuItem} text-ink hover:bg-[#f3f4f6]`} type="button" role="menuitem" onClick={() => { setMenuOpen(false); editRef.current?.querySelector("button")?.click(); }}><Pencil className="size-4 text-[#8b9298]" strokeWidth={1.75} aria-hidden="true" /> Editar</button>
                <button className={`${menuItem} text-mahogany hover:bg-mahogany/10`} type="button" role="menuitem" onClick={() => { setMenuOpen(false); onDelete(product); }}><Trash2 className="size-4" strokeWidth={1.75} aria-hidden="true" /> Eliminar</button>
              </div>
            )}
          </div>
          <div ref={editRef} className="contents">
            <ProductEditDialog product={product} categories={categories} triggerClass="sr-only" triggerContent="Editar" />
          </div>
        </>
      )}
    </div>
  );
}