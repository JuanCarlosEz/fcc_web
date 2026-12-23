"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { Pencil, Settings2, X } from "lucide-react";
import { createProductCategoryAction, updateProductCategoryAction } from "@/app/productos/categoria-actions";
import { useToast } from "@/components/toast-provider";
import { Input } from "@/components/ui/input";

export type ProductCategoryOption = { id: string; nombre: string };

const btnPrimary = "inline-flex min-h-10 shrink-0 items-center justify-center rounded-[9px] bg-sage px-4 text-[13px] font-semibold text-white transition-colors hover:bg-sage-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage disabled:cursor-not-allowed disabled:opacity-60";
const btnGhost = "inline-flex min-h-10 shrink-0 items-center justify-center rounded-[9px] border border-[#d5dae0] bg-white px-3 text-xs font-semibold text-ink transition-colors hover:bg-[#f3f4f6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage";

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

  const dialog = open ? (
    <div className="fixed inset-0 z-[1300] grid place-items-center bg-black/45 p-3 backdrop-blur-sm sm:p-5" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}>
      <section className="max-h-[85dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-line bg-ivory p-4 shadow-[0_18px_50px_rgba(28,36,40,.2)] sm:p-5" role="dialog" aria-modal="true" aria-labelledby="category-dialog-title">
        <header className="mb-3 flex items-center justify-between gap-3">
          <div>
            <h2 className="m-0 text-base font-semibold tracking-tight text-ink" id="category-dialog-title">Categorías de productos</h2>
            <p className="m-0 mt-0.5 text-xs text-muted">Agrega categorías o cambia sus nombres.</p>
          </div>
          <button type="button" className="grid size-9 shrink-0 place-items-center rounded-lg text-muted transition-colors hover:bg-[#f3f4f6] hover:text-ink" onClick={() => setOpen(false)} aria-label="Cerrar">
            <X className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </header>
        <div className="mb-3 grid gap-1.5">
          <label className="text-[13px] font-semibold text-ink/80" htmlFor="nueva-categoria">Nueva categoría</label>
          <div className="flex gap-2">
            <Input className="min-w-0 flex-1" id="nueva-categoria" value={newName} onChange={(event) => setNewName(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); if (validateCategoryName(newName)) run(() => createProductCategoryAction(newName)); } }} minLength={2} maxLength={80} placeholder="Ej. Cómodas" />
            <button className={btnPrimary} type="button" onClick={() => { if (validateCategoryName(newName)) run(() => createProductCategoryAction(newName)); }} disabled={pending}>Agregar</button>
          </div>
        </div>
        <div className="grid gap-1.5" aria-label="Categorías existentes">
          {categories.map((category) => (
            <div className="flex min-h-11 items-center justify-between gap-2 rounded-xl border border-line bg-white px-3 py-1.5 text-[13px]" key={category.id}>
              {editingId === category.id ? (
                <div className="flex w-full items-center gap-2">
                  <Input className="min-w-0 flex-1" aria-label="Nombre de categoría" value={editingName} onChange={(event) => setEditingName(event.target.value)} minLength={2} maxLength={80} required />
                  <button className={btnPrimary} type="button" onClick={() => { if (validateCategoryName(editingName)) run(() => updateProductCategoryAction(category.id, editingName)); }} disabled={pending}>Guardar</button>
                  <button className={btnGhost} type="button" onClick={() => setEditingId(null)}>Cancelar</button>
                </div>
              ) : <>
                <span className="min-w-0 flex-1 truncate font-semibold text-ink">{category.nombre}</span>
                <button className="grid size-8 place-items-center rounded-lg border-0 bg-transparent text-muted transition-colors hover:bg-[#e6eef2] hover:text-sage focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage" type="button" title="Editar" aria-label={`Editar ${category.nombre}`} onClick={() => { setEditingId(category.id); setEditingName(category.nombre); }}>
                  <Pencil className="size-4" strokeWidth={1.75} aria-hidden="true" />
                </button>
              </>}
            </div>
          ))}
          {categories.length === 0 && <p className="m-0 rounded-lg bg-[#f8f9fa] p-4 text-center text-[13px] text-muted">No hay categorías registradas.</p>}
        </div>
      </section>
    </div>
  ) : null;

  return (
    <>
      <button className="inline-flex min-h-7 items-center gap-1 rounded-md border-0 bg-transparent px-2 text-xs font-semibold text-sage transition-colors hover:bg-sage/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage" type="button" onClick={() => setOpen(true)} aria-haspopup="dialog">
        <Settings2 className="size-3.5" strokeWidth={1.75} aria-hidden="true" /> Administrar
      </button>
      {dialog && createPortal(dialog, document.body)}
    </>
  );
}