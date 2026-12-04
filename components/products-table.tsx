"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { deleteProductAction } from "@/app/productos/actions";
import { useToast } from "@/components/toast-provider";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { ProductViewDialog } from "@/components/product-view-dialog";
import { type ProductCategoryOption } from "@/components/product-category-manager";
import { type ProductFormValues } from "@/components/product-form";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

type ProductRow = Omit<ProductFormValues, "id"> & {
  id: string;
  categoria: string;
};

type MeasureRange = { min: string; max: string };

export function ProductsTable({ products, categories, isAdmin }: { products: ProductRow[]; categories: ProductCategoryOption[]; isAdmin: boolean }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [productToDelete, setProductToDelete] = useState<ProductRow | null>(null);
  const pushToast = useToast();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [colorFilter, setColorFilter] = useState("");
  const [widthFilter, setWidthFilter] = useState<MeasureRange>({ min: "", max: "" });
  const [heightFilter, setHeightFilter] = useState<MeasureRange>({ min: "", max: "" });
  const [depthFilter, setDepthFilter] = useState<MeasureRange>({ min: "", max: "" });
  const productCategoryNames = useMemo(() => [...new Set(products.map((product) => product.categoria))].sort((a, b) => a.localeCompare(b, "es")), [products]);
  const colors = useMemo(() => [...new Set(products.flatMap((product) => product.colores.map((color) => color.nombre)))].sort((a, b) => a.localeCompare(b, "es")), [products]);
  const normalizedSearch = search.trim().toLocaleLowerCase("es");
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
    const matchesWidth = matchesMeasure(product.ancho, widthFilter);
    const matchesHeight = matchesMeasure(product.alto, heightFilter);
    const matchesDepth = matchesMeasure(product.profundidad, depthFilter);
    return matchesSearch && matchesCategory && matchesColor && matchesWidth && matchesHeight && matchesDepth;
  });

  function deleteProduct(product: ProductRow) {
    setPendingId(product.id);
    startTransition(async () => {
      const result = await deleteProductAction(product.id);
      setPendingId(null);
      pushToast(result.ok ? "success" : "error", result.message);
      if (result.ok) {
        setProductToDelete(null);
        router.refresh();
      }
    });
  }

  if (products.length === 0) {
    return (
      <div className="products-empty-state rounded-xl border border-dashed border-stone-300 bg-white p-8 text-center shadow-sm">
        <strong className="text-sm font-semibold text-ink">Aún no hay productos registrados.</strong>
        <p className="mt-2 text-sm text-muted">Usa “Agregar producto” para crear el primero.</p>
      </div>
    );
  }

  return (
    <div className="products-list-section grid min-w-0 gap-4">
      <div className="product-filters grid grid-cols-1 gap-4 rounded-xl border border-stone-200 bg-white p-4 shadow-sm sm:grid-cols-2 xl:grid-cols-4 sm:p-5" aria-label="Filtros de productos">
        <div className="product-filter product-search-filter grid min-w-0 gap-2 xl:col-span-2">
          <label className="text-xs font-semibold text-stone-600" htmlFor="buscar-producto">Nombre o código</label>
          <Input id="buscar-producto" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar producto…" />
        </div>
        <div className="product-filter grid min-w-0 gap-2">
          <label className="text-xs font-semibold text-stone-600" htmlFor="filtrar-categoria">Categoría</label>
          <Select id="filtrar-categoria" value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
            <option value="">Todas</option>
            {productCategoryNames.map((category) => <option key={category} value={category}>{category}</option>)}
          </Select>
        </div>
        <div className="product-filter grid min-w-0 gap-2">
          <label className="text-xs font-semibold text-stone-600" htmlFor="filtrar-color">Color</label>
          <Select id="filtrar-color" value={colorFilter} onChange={(event) => setColorFilter(event.target.value)}>
            <option value="">Todos</option>
            {colors.map((color) => <option key={color} value={color}>{color}</option>)}
          </Select>
        </div>
        <div className="product-measurement-filters grid grid-cols-1 gap-3 sm:col-span-2 sm:grid-cols-3 xl:col-span-4" aria-label="Filtrar por medidas en centímetros">
          <label className="product-measurement-filter grid gap-2 text-xs font-semibold text-stone-600">
            <span>Ancho (cm)</span>
            <div className="flex min-w-0 gap-2"><Input className="min-w-0" type="number" min="0" step="0.01" aria-label="Ancho mínimo en centímetros" placeholder="Mín." value={widthFilter.min} onChange={(event) => setWidthFilter({ ...widthFilter, min: event.target.value })} /><Input className="min-w-0" type="number" min="0" step="0.01" aria-label="Ancho máximo en centímetros" placeholder="Máx." value={widthFilter.max} onChange={(event) => setWidthFilter({ ...widthFilter, max: event.target.value })} /></div>
          </label>
          <label className="product-measurement-filter grid gap-2 text-xs font-semibold text-stone-600">
            <span>Altura (cm)</span>
            <div className="flex min-w-0 gap-2"><Input className="min-w-0" type="number" min="0" step="0.01" aria-label="Altura mínima en centímetros" placeholder="Mín." value={heightFilter.min} onChange={(event) => setHeightFilter({ ...heightFilter, min: event.target.value })} /><Input className="min-w-0" type="number" min="0" step="0.01" aria-label="Altura máxima en centímetros" placeholder="Máx." value={heightFilter.max} onChange={(event) => setHeightFilter({ ...heightFilter, max: event.target.value })} /></div>
          </label>
          <label className="product-measurement-filter grid gap-2 text-xs font-semibold text-stone-600">
            <span>Fondo (cm)</span>
            <div className="flex min-w-0 gap-2"><Input className="min-w-0" type="number" min="0" step="0.01" aria-label="Fondo mínimo en centímetros" placeholder="Mín." value={depthFilter.min} onChange={(event) => setDepthFilter({ ...depthFilter, min: event.target.value })} /><Input className="min-w-0" type="number" min="0" step="0.01" aria-label="Fondo máximo en centímetros" placeholder="Máx." value={depthFilter.max} onChange={(event) => setDepthFilter({ ...depthFilter, max: event.target.value })} /></div>
          </label>
        </div>
        <span className="product-filter-count text-right text-xs text-muted sm:col-span-2 xl:col-span-4" aria-live="polite">{filteredProducts.length} de {products.length} productos</span>
      </div>
      {filteredProducts.length ? (
        <div className="product-cards-grid grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4" aria-label="Catálogo de productos">
          {filteredProducts.map((product) => {
            return (
              <ProductViewDialog key={product.id} product={product} categories={categories} isAdmin={isAdmin} onDelete={setProductToDelete} />
            );
          })}
        </div>
      ) : (
        <div className="product-no-results rounded-xl border border-dashed border-stone-300 bg-white p-8 text-center text-sm text-muted">No se encontraron productos con esos filtros.</div>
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
