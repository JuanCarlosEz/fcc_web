"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createProductCategoryAction, updateProductCategoryAction } from "@/app/productos/categoria-actions";
import { useToast } from "@/components/toast-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export type ProductCategoryOption = { id: string; nombre: string };

export function ProductCategoryManager({ categories }: { categories: ProductCategoryOption[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const pushToast = useToast();
  const [pending, startTransition] = useTransition();

  function run(action: () => Promise<{ ok: boolean; message: string }>) {
    startTransition(async () => {
      const result = await action();
      pushToast(result.ok ? "success" : "error", result.message);
      if (result.ok) {
        setNewName("");
        setEditingId(null);
        router.refresh();
      }
    });
  }

  function validateCategoryName(value: string) {
    const name = value.trim();
    if (name.length < 2 || name.length > 80) {
      pushToast("error", "El nombre de la categoría debe tener entre 2 y 80 caracteres.");
      return false;
    }
    return true;
  }

  return (
    <>
      <button className="category-manage-button inline-flex min-h-8 items-center rounded-md border border-sage/30 bg-sage/5 px-2.5 text-xs font-semibold text-sage transition hover:bg-sage/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage" type="button" onClick={() => setOpen(true)} aria-haspopup="dialog">
        Administrar categorías
      </button>
      {open && (
        <div className="category-dialog-backdrop fixed inset-0 z-[1300] grid place-items-center bg-black/50 p-3 backdrop-blur-sm sm:p-5" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}>
          <section className="category-dialog max-h-[85dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-stone-200 bg-white p-5 shadow-2xl sm:p-6" role="dialog" aria-modal="true" aria-labelledby="category-dialog-title">
            <header className="category-dialog-header mb-5 flex items-start justify-between gap-4">
              <div><h2 className="text-lg font-semibold text-ink" id="category-dialog-title">Categorías de productos</h2><p className="mt-1 text-sm text-muted">Agrega categorías o cambia sus nombres.</p></div>
              <button type="button" className="grid size-9 shrink-0 place-items-center rounded-lg border border-stone-200 bg-white text-xl text-stone-600 hover:bg-stone-100" onClick={() => setOpen(false)} aria-label="Cerrar">×</button>
            </header>
            <div className="category-add-form mb-5 grid gap-2">
              <label className="text-sm font-medium text-stone-700" htmlFor="nueva-categoria">Nueva categoría</label>
              <div className="flex flex-col gap-2 sm:flex-row"><Input className="min-w-0 flex-1" id="nueva-categoria" value={newName} onChange={(event) => setNewName(event.target.value)} minLength={2} maxLength={80} placeholder="Ej. Cómodas" /><Button className="sm:min-w-24" type="button" onClick={() => { if (validateCategoryName(newName)) run(() => createProductCategoryAction(newName)); }} disabled={pending}>Agregar</Button></div>
            </div>
            <div className="category-list grid gap-2" aria-label="Categorías existentes">
              {categories.map((category) => (
                <div className="category-list-row flex min-h-11 flex-wrap items-center justify-between gap-2 rounded-lg border border-stone-200 px-3 py-2 text-sm" key={category.id}>
                  {editingId === category.id ? (
                    <div className="category-edit-controls flex w-full flex-wrap items-center gap-2">
                      <Input className="min-w-0 flex-1" aria-label="Nombre de categoría" value={editingName} onChange={(event) => setEditingName(event.target.value)} minLength={2} maxLength={80} required />
                      <Button size="sm" type="button" onClick={() => { if (validateCategoryName(editingName)) run(() => updateProductCategoryAction(category.id, editingName)); }} disabled={pending}>Guardar</Button>
                      <Button size="sm" variant="outline" type="button" onClick={() => setEditingId(null)}>Cancelar</Button>
                    </div>
                  ) : <><span className="min-w-0 flex-1 font-medium text-ink">{category.nombre}</span><Button size="sm" variant="outline" type="button" onClick={() => { setEditingId(category.id); setEditingName(category.nombre); }}>Editar</Button></>}
                </div>
              ))}
              {categories.length === 0 && <p className="rounded-lg bg-stone-50 p-4 text-center text-sm text-muted">No hay categorías registradas.</p>}
            </div>
          </section>
        </div>
      )}
    </>
  );
}
