"use client";

import { ActionDialog } from "@/components/action-dialog";
import { useEffect, useRef, useState } from "react";
import { Armchair, ChevronLeft, ChevronRight, EllipsisVertical, Eye, EyeOff, Pencil, Trash2 } from "lucide-react";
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
  const images = product.imagenesUrl?.length ? product.imagenesUrl : product.imagenUrl ? [product.imagenUrl] : [];
  const imageColors = product.imagenesColor ?? [];
  const norm = (value: string) => value.trim().toLocaleLowerCase("es");
  const colorNameOf = (index: number) => norm(imageColors[index] ?? "");
  const hasLinks = imageColors.some((name) => product.colores.some((color) => norm(color.nombre) === norm(name ?? "")));
  const allIdx = images.map((_, index) => index);

  const [colorIndex, setColorIndex] = useState(() => {
    const first = hasLinks ? product.colores.findIndex((color) => norm(color.nombre) === colorNameOf(0)) : 0;
    return first >= 0 ? first : 0;
  });
  const [pos, setPos] = useState(0);
  const [showPrice, setShowPrice] = useState(true);

  const selected = product.colores[colorIndex];
  const ownIdx = hasLinks && selected ? allIdx.filter((i) => colorNameOf(i) === norm(selected.nombre)) : [];
  const generalIdx = allIdx.filter((i) => !product.colores.some((color) => norm(color.nombre) === colorNameOf(i)));
  const galleryIdx = !hasLinks ? allIdx : ownIdx.length ? ownIdx : generalIdx.length ? generalIdx : allIdx;
  const safePos = Math.min(pos, Math.max(0, galleryIdx.length - 1));
  const currentImage = galleryIdx[safePos];
  const usingFallback = hasLinks && Boolean(selected) && ownIdx.length === 0 && images.length > 0;

  const measure = (value: string | null) => (value ? `${value} cm` : "—");
  const dims: [string, string][] = [["Ancho", measure(product.ancho)], ["Alto", measure(product.alto)], ["Fondo", measure(product.profundidad)]];
  const arrow = "absolute top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full border border-line bg-white/95 text-ink shadow-sm transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage";

  function go(delta: number) {
    if (!galleryIdx.length) return;
    setPos((safePos + delta + galleryIdx.length) % galleryIdx.length);
  }

  function pickColor(index: number) {
    setColorIndex(index);
    setPos(!hasLinks && images.length ? Math.min(index, images.length - 1) : 0);
  }

  return (
    <div className="grid gap-4 p-4 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] md:p-5">
      <div className="flex min-w-0 flex-col-reverse gap-2 md:flex-row">
        {galleryIdx.length > 1 && (
          <div className="flex gap-2 overflow-auto md:max-h-[26rem] md:w-28 md:shrink-0 md:flex-col md:overflow-y-auto" aria-label="Miniaturas">
            {galleryIdx.map((imageIdx, position) => (
              <button key={`${images[imageIdx]}-${imageIdx}`} type="button" onClick={() => setPos(position)} aria-label={`Ver imagen ${position + 1}`} aria-current={safePos === position}
                className={`relative size-28 shrink-0 overflow-hidden rounded-lg border bg-[#f3f4f6] p-0 transition-colors ${safePos === position ? "border-sage ring-2 ring-sage/25" : "border-line hover:border-[#bfc6ce]"}`}>
                <img className="size-full object-cover" src={images[imageIdx]} alt="" />
              </button>
            ))}
          </div>
        )}
        <div className="relative grid aspect-[4/3] min-w-0 flex-1 place-items-center overflow-hidden rounded-lg border border-line bg-white p-3">
          {images.length
            ? <img className="size-full object-contain" src={images[currentImage] ?? images[0]} alt={`${product.nombre}${selected ? `, color ${selected.nombre}` : ""}, imagen ${safePos + 1} de ${galleryIdx.length}`} />
            : <span className="inline-flex items-center gap-2 text-sm text-muted"><Armchair className="size-4" strokeWidth={1.75} aria-hidden="true" /> Sin imagen</span>}
          {galleryIdx.length > 1 && <>
            <button type="button" className={`${arrow} left-2`} aria-label="Imagen anterior" onClick={() => go(-1)}><ChevronLeft className="size-4" strokeWidth={2} aria-hidden="true" /></button>
            <button type="button" className={`${arrow} right-2`} aria-label="Imagen siguiente" onClick={() => go(1)}><ChevronRight className="size-4" strokeWidth={2} aria-hidden="true" /></button>
            <span className="absolute bottom-2 right-2 rounded-md bg-black/50 px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-white">{safePos + 1} / {galleryIdx.length}</span>
          </>}
        </div>
      </div>

      <div className="grid min-w-0 content-start gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-[#e6eef2] px-2 py-0.5 text-[11px] font-semibold text-sage">{product.categoria}</span>
          <span className="font-mono text-[11px] text-muted">{product.codigo}</span>
        </div>

        <div className="flex h-9 items-center gap-2 border-b border-line pb-3">
          {showPrice && <p className="m-0 text-2xl font-semibold leading-none tracking-tight text-ink tabular-nums">S/ {product.precio}</p>}
          <button type="button" className={`grid size-8 place-items-center rounded-lg border-0 bg-transparent text-[#8b9298] transition-colors hover:bg-[#f3f4f6] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage ${showPrice ? "" : "ml-auto"}`} onClick={() => setShowPrice((value) => !value)} aria-pressed={!showPrice} aria-label={showPrice ? "Ocultar precio" : "Mostrar precio"} title={showPrice ? "Ocultar precio" : "Mostrar precio"}>
            {showPrice ? <Eye className="size-[18px]" strokeWidth={1.75} aria-hidden="true" /> : <EyeOff className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />}
          </button>
        </div>

        <div className="grid gap-1.5">
          <p className="m-0 text-xs font-semibold text-ink/80">Colores{selected && <span className="font-normal text-muted"> · {selected.nombre}{hasLinks && ownIdx.length > 0 ? ` (${ownIdx.length} ${ownIdx.length === 1 ? "foto" : "fotos"})` : ""}</span>}</p>
          {product.colores.length ? (
            <div className="flex flex-wrap gap-2">
              {product.colores.map((color, index) => (
                <button key={color.nombre} type="button" title={color.nombre} aria-label={color.nombre} aria-pressed={colorIndex === index} onClick={() => pickColor(index)}
                  className={`size-8 rounded-lg border p-0 transition-all ${colorIndex === index ? "border-sage ring-2 ring-sage/25 ring-offset-2" : "border-[#d5dae0] hover:border-[#9aa3ad]"}`}
                  style={colorSwatch(color.nombre, color.hex)} />
              ))}
            </div>
          ) : <p className="m-0 text-xs text-muted">Sin colores registrados.</p>}
          {usingFallback && <p className="m-0 text-xs text-muted">Este color aún no tiene fotos propias; se muestran las demás.</p>}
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
        headerAction={<StockPill stock={product.stock} />}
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