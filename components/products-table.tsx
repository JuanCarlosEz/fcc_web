"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { Armchair, Plus, Ruler, Search, X } from "lucide-react";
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

const btnPrimary = "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-[9px] bg-sage px-4 text-[13px] font-semibold text-white shadow-sm transition-colors hover:bg-sage-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2";
const btnGhost = "inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-[9px] border border-line bg-ivory px-3 text-xs font-semibold text-ink transition-colors hover:bg-fresno focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage";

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
      <div className="grid place-items-center gap-3 rounded-card border border-dashed border-line bg-ivory px-6 py-12 text-center shadow-card">
        <span className="grid size-11 place-items-center rounded-xl bg-oak/30 text-walnut" aria-hidden="true"><Armchair className="size-5" strokeWidth={1.75} /></span>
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
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-ivory px-4 py-3 shadow-card">
        <div className="min-w-0">
          <h2 className="m-0 text-[17px] font-semibold tracking-tight text-ink">Gestión de productos</h2>
          <p className="m-0 mt-0.5 text-xs text-muted">Administra las características, colores y precios del catálogo.</p>
        </div>
        {addButton}
      </div>

      <div className="grid gap-2 rounded-card border border-line bg-ivory p-3 shadow-card" role="search" aria-label="Filtros de productos">
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1">
            <label className="sr-only" htmlFor="buscar-producto">Buscar producto</label>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" strokeWidth={1.75} aria-hidden="true" />
            <Input id="buscar-producto" className="pl-9" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar por nombre o código…" />
          </div>
          <label className="sr-only" htmlFor="filtrar-categoria">Categoría</label>
          <Select id="filtrar-categoria" className="lg:w-48" value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
            <option value="">Todas las categorías</option>
            {productCategoryNames.map((category) => <option key={category} value={category}>{category}</option>)}
          </Select>
          <label className="sr-only" htmlFor="filtrar-color">Color</label>
          <Select id="filtrar-color" className="lg:w-40" value={colorFilter} onChange={(event) => setColorFilter(event.target.value)}>
            <option value="">Todos los colores</option>
            {colors.map((color) => <option key={color} value={color}>{color}</option>)}
          </Select>
          <button className={btnGhost} type="button" aria-expanded={showMeasures} onClick={() => setShowMeasures((value) => !value)}>
            <Ruler className="size-3.5" strokeWidth={1.75} aria-hidden="true" /> Medidas
            {measureCount > 0 && <span className="grid min-w-4 place-items-center rounded-full bg-sage px-1 text-[10px] font-semibold leading-4 text-white">{measureCount}</span>}
          </button>
          {hasFilters && (
            <button className={btnGhost} type="button" onClick={clearFilters}>
              <X className="size-3.5" strokeWidth={2} aria-hidden="true" /> Limpiar
            </button>
          )}
          <p className="m-0 whitespace-nowrap text-xs text-muted" aria-live="polite">{filteredProducts.length} de {products.length}</p>
        </div>
        {showMeasures && (
          <div className="grid gap-2 border-t border-line pt-2 md:grid-cols-3">
            <RangeField label="Ancho" value={widthFilter} onChange={setWidthFilter} />
            <RangeField label="Alto" value={heightFilter} onChange={setHeightFilter} />
            <RangeField label="Fondo" value={depthFilter} onChange={setDepthFilter} />
          </div>
        )}
      </div>

      {filteredProducts.length ? (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] gap-3" aria-label="Catálogo de productos">
          {filteredProducts.map((product) => (
            <ProductViewDialog key={product.id} product={product} categories={categories} isAdmin={isAdmin} onDelete={setProductToDelete} />
          ))}
        </div>
      ) : (
        <div className="grid place-items-center gap-1 rounded-card border border-dashed border-line bg-ivory px-6 py-10 text-center">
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