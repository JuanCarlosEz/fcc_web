"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { Armchair, ChevronDown, ChevronLeft, ChevronRight, Palette, Plus, Ruler, Search, Tag, X } from "lucide-react";
import { deleteProductAction } from "@/app/productos/actions";
import { useToast } from "@/components/toast-provider";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { ProductViewDialog } from "@/components/product-view-dialog";
import { ProductCreateDialog } from "@/components/product-form-dialog";
import { type ProductCategoryOption } from "@/components/product-category-manager";
import { type ProductFormValues } from "@/components/product-form";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

type ProductRow = Omit<ProductFormValues, "id"> & {
  id: string;
  categoria: string;
};

type MeasureRange = { min: string; max: string };

const btnPrimary = "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-md bg-sage px-4 text-[13px] font-semibold text-white shadow-sm transition-colors hover:bg-sage-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2";
const btnGhost = "inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[#d5dae0] bg-white px-3 text-[13px] font-medium text-[#4b5259] shadow-[0_1px_2px_rgba(16,24,40,.04)] transition-colors hover:border-[#bfc6ce] hover:bg-[#f8f9fa] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage";
const iconPad = { paddingLeft: "2.25rem", paddingRight: "2.25rem" } as const;
const iconLeft = "pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8b9298]";
const iconRight = "pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-[#8b9298]";
const PAGE_SIZE = 12;

function pageItems(current: number, total: number): (number | "…")[] {
  if (total <= 5) return Array.from({ length: total }, (_, index) => index + 1);
  const numbers = [...new Set([1, total, current - 1, current, current + 1])].filter((n) => n >= 1 && n <= total).sort((a, b) => a - b);
  const out: (number | "…")[] = [];
  numbers.forEach((n, index) => {
    if (index > 0 && n - numbers[index - 1] > 1) out.push("…");
    out.push(n);
  });
  return out;
}
function RangeField({ label, value, onChange }: { label: string; value: MeasureRange; onChange: (next: MeasureRange) => void }) {
  return (
    <fieldset className="m-0 flex min-w-0 items-center gap-2 border-0 p-0">
      <legend className="sr-only">{label} en centímetros</legend>
      <span className="w-12 shrink-0 text-xs font-semibold text-ink/80">{label}</span>
      <Input className="min-w-0" type="number" min="0" step="0.01" aria-label={`${label} mínimo en centímetros`} placeholder="Mín." value={value.min} onChange={(event) => onChange({ ...value, min: event.target.value })} />
      <span className="text-muted" aria-hidden="true">–</span>
      <Input className="min-w-0" type="number" min="0" step="0.01" aria-label={`${label} máximo en centímetros`} placeholder="Máx." value={value.max} onChange={(event) => onChange({ ...value, max: event.target.value })} />
      <span className="text-xs text-muted">cm</span>
    </fieldset>
  );
}

export function ProductsTable({ products, categories, isAdmin, suggestedCode }: { products: ProductRow[]; categories: ProductCategoryOption[]; isAdmin: boolean; suggestedCode: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [productToDelete, setProductToDelete] = useState<ProductRow | null>(null);
  const pushToast = useToast();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [colorFilter, setColorFilter] = useState("");
  const [showMeasures, setShowMeasures] = useState(false);
  const [widthFilter, setWidthFilter] = useState<MeasureRange>({ min: "", max: "" });
  const [heightFilter, setHeightFilter] = useState<MeasureRange>({ min: "", max: "" });
  const [depthFilter, setDepthFilter] = useState<MeasureRange>({ min: "", max: "" });
  const productCategoryNames = useMemo(() => [...new Set(products.map((product) => product.categoria))].sort((a, b) => a.localeCompare(b, "es")), [products]);
  const colors = useMemo(() => [...new Set(products.flatMap((product) => product.colores.map((color) => color.nombre)))].sort((a, b) => a.localeCompare(b, "es")), [products]);
  const normalizedSearch = search.trim().toLocaleLowerCase("es");
  const measureCount = [widthFilter, heightFilter, depthFilter].filter((range) => range.min || range.max).length;
  const hasFilters = Boolean(normalizedSearch) || Boolean(categoryFilter) || Boolean(colorFilter) || measureCount > 0;

  function matchesMeasure(value: string | null, range: MeasureRange) {
    if (!range.min && !range.max) return true;
    if (value === null) return false;
    const measurement = Number(value);
    return (!range.min || measurement >= Number(range.min)) && (!range.max || measurement <= Number(range.max));
  }

  const filteredProducts = products.filter((product) => {
    const matchesSearch = !normalizedSearch || product.nombre.toLocaleLowerCase("es").includes(normalizedSearch) || product.codigo.toLocaleLowerCase("es").includes(normalizedSearch);
    const matchesCategory = !categoryFilter || product.categoria === categoryFilter;
    const matchesColor = !colorFilter || product.colores.some((color) => color.nombre.toLocaleLowerCase("es") === colorFilter.toLocaleLowerCase("es"));
    return matchesSearch && matchesCategory && matchesColor && matchesMeasure(product.ancho, widthFilter) && matchesMeasure(product.alto, heightFilter) && matchesMeasure(product.profundidad, depthFilter);
  });

  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageStart = (currentPage - 1) * PAGE_SIZE;
  const visibleProducts = filteredProducts.slice(pageStart, pageStart + PAGE_SIZE);

  useEffect(() => {
    setPage(1);
  }, [normalizedSearch, categoryFilter, colorFilter, widthFilter, heightFilter, depthFilter]);

  function clearFilters() {
    setSearch("");
    setCategoryFilter("");
    setColorFilter("");
    setWidthFilter({ min: "", max: "" });
    setHeightFilter({ min: "", max: "" });
    setDepthFilter({ min: "", max: "" });
  }

  function deleteProduct(product: ProductRow) {
    startTransition(async () => {
      const result = await deleteProductAction(product.id);
      pushToast(result.ok ? "success" : "error", result.message);
      if (result.ok) {
        setProductToDelete(null);
        router.refresh();
      }
    });
  }

  const addButton = isAdmin ? (
    <ProductCreateDialog
      suggestedCode={suggestedCode}
      categories={categories}
      triggerClass={btnPrimary}
      triggerContent={<><Plus className="size-4" strokeWidth={2} aria-hidden="true" /> Agregar producto</>}
    />
  ) : null;

  if (products.length === 0) {
    return (
      <div className="grid place-items-center gap-3 rounded-card border border-dashed border-line bg-white px-6 py-12 text-center shadow-card">
        <span className="grid size-11 place-items-center rounded-lg bg-[#e6eef2] text-sage" aria-hidden="true"><Armchair className="size-5" strokeWidth={1.75} /></span>
        <div>
          <strong className="block text-sm font-semibold text-ink">Aún no hay productos registrados</strong>
          <p className="m-0 mt-1 text-xs text-muted">{isAdmin ? "Crea el primero para armar el catálogo." : "Cuando se registren, aparecerán aquí."}</p>
        </div>
        {addButton}
      </div>
    );
  }

  return (
    <div className="grid min-w-0 gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="m-0 text-lg font-semibold tracking-tight text-ink">Gestión de productos</h2>
        {addButton}
      </div>

      <div className="grid gap-2" role="search" aria-label="Filtros de productos">
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1">
            <label className="sr-only" htmlFor="buscar-producto">Buscar producto</label>
            <Search className={iconLeft} strokeWidth={1.75} aria-hidden="true" />
            <Input id="buscar-producto" style={{ paddingLeft: "2.25rem" }} type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar por nombre o código…" />
          </div>
          <div className="relative lg:w-52">
            <label className="sr-only" htmlFor="filtrar-categoria">Categoría</label>
            <Tag className={iconLeft} strokeWidth={1.75} aria-hidden="true" />
            <Select id="filtrar-categoria" style={iconPad} value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
              <option value="">Todas las categorías</option>
              {productCategoryNames.map((category) => <option key={category} value={category}>{category}</option>)}
            </Select>
            <ChevronDown className={iconRight} strokeWidth={1.75} aria-hidden="true" />
          </div>
          <div className="relative lg:w-48">
            <label className="sr-only" htmlFor="filtrar-color">Color</label>
            <Palette className={iconLeft} strokeWidth={1.75} aria-hidden="true" />
            <Select id="filtrar-color" style={iconPad} value={colorFilter} onChange={(event) => setColorFilter(event.target.value)}>
              <option value="">Todos los colores</option>
              {colors.map((color) => <option key={color} value={color}>{color}</option>)}
            </Select>
            <ChevronDown className={iconRight} strokeWidth={1.75} aria-hidden="true" />
          </div>
          <button className={btnGhost} type="button" aria-expanded={showMeasures} onClick={() => setShowMeasures((value) => !value)}>
            <Ruler className="size-4 text-[#8b9298]" strokeWidth={1.75} aria-hidden="true" /> Medidas
            {measureCount > 0 && <span className="grid min-w-4 place-items-center rounded-full bg-sage px-1 text-[10px] font-semibold leading-4 text-white">{measureCount}</span>}
          </button>
          {hasFilters && (
            <button className="inline-flex h-10 shrink-0 items-center justify-center gap-1 rounded-lg border-0 bg-transparent px-2.5 text-xs font-semibold text-sage transition-colors hover:bg-sage/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage" type="button" onClick={clearFilters}>
              <X className="size-3.5" strokeWidth={2} aria-hidden="true" /> Limpiar
            </button>
          )}
          <span className="shrink-0 px-1 text-xs font-medium tabular-nums text-[#6b7280]" aria-live="polite">{filteredProducts.length} de {products.length}</span>
        </div>
        {showMeasures && (
          <div className="grid gap-2 rounded-card border border-line bg-white p-2.5 shadow-card md:grid-cols-3">
            <RangeField label="Ancho" value={widthFilter} onChange={setWidthFilter} />
            <RangeField label="Alto" value={heightFilter} onChange={setHeightFilter} />
            <RangeField label="Fondo" value={depthFilter} onChange={setDepthFilter} />
          </div>
        )}
      </div>

      {filteredProducts.length ? (
        <>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(13rem,1fr))] gap-3" aria-label="Catálogo de productos">
            {visibleProducts.map((product) => (
              <ProductViewDialog key={product.id} product={product} categories={categories} isAdmin={isAdmin} onDelete={setProductToDelete} />
            ))}
          </div>
          <nav className="flex flex-wrap items-center justify-between gap-3 pt-1" aria-label="Paginación">
            <p className="m-0 text-xs text-[#6b7280]">Mostrando <b className="font-semibold text-ink">{pageStart + 1}–{Math.min(pageStart + PAGE_SIZE, filteredProducts.length)}</b> de {filteredProducts.length} productos</p>
            {totalPages > 1 && (
              <div className="flex items-center gap-1">
                <button className="grid size-8 place-items-center rounded-lg border-0 bg-transparent text-[#4b5259] transition-colors hover:bg-white disabled:opacity-40 disabled:hover:bg-transparent" type="button" aria-label="Página anterior" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>
                  <ChevronLeft className="size-4" strokeWidth={1.75} aria-hidden="true" />
                </button>
                {pageItems(currentPage, totalPages).map((item, index) => item === "…"
                  ? <span key={`gap-${index}`} className="grid size-8 place-items-center text-xs text-[#8b9298]">…</span>
                  : <button key={item} type="button" aria-label={`Página ${item}`} aria-current={item === currentPage ? "page" : undefined} onClick={() => setPage(item)}
                      className={`grid size-8 place-items-center rounded-lg border-0 text-xs font-semibold tabular-nums transition-colors ${item === currentPage ? "bg-sage text-white" : "bg-transparent text-[#4b5259] hover:bg-white"}`}>{item}</button>)}
                <button className="grid size-8 place-items-center rounded-lg border-0 bg-transparent text-[#4b5259] transition-colors hover:bg-white disabled:opacity-40 disabled:hover:bg-transparent" type="button" aria-label="Página siguiente" disabled={currentPage === totalPages} onClick={() => setPage(currentPage + 1)}>
                  <ChevronRight className="size-4" strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>
            )}
          </nav>
        </>
      ) : (
        <div className="grid place-items-center gap-1 rounded-card border border-dashed border-line bg-white px-6 py-10 text-center">
          <strong className="text-sm font-semibold text-ink">No hay productos que coincidan</strong>
          <p className="m-0 text-xs text-muted">Prueba con otro nombre, categoría, color o medida.</p>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(productToDelete)}
        title="Eliminar Producto"
        description={productToDelete ? `¿Deseas eliminar ${productToDelete.nombre} (${productToDelete.codigo})? Esta acción no se puede deshacer.` : "Esta acción no se puede deshacer."}
        confirmLabel="Aceptar"
        pending={isPending}
        onCancel={() => setProductToDelete(null)}
        onConfirm={() => { if (productToDelete) deleteProduct(productToDelete); }}
      />
    </div>
  );
}