"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ProductForm, type ProductFormValues } from "@/components/product-form";
import { type ProductCategoryOption } from "@/components/product-category-manager";
import { useToast } from "@/components/toast-provider";

function ProductFormDialog({ product, suggestedCode, categories, trigger, triggerClass, title, description, eyebrow, successRedirect }: {
  product?: ProductFormValues;
  suggestedCode?: string;
  categories: ProductCategoryOption[];
  trigger: ReactNode;
  triggerClass: string;
  title: string;
  description: string;
  eyebrow: string;
  successRedirect?: string;
}) {
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const router = useRouter();
  const pushToast = useToast();

  const close = useCallback(() => setOpen(false), []);
  const handleSuccess = useCallback((message: string) => {
    pushToast("success", message);
    setOpen(false);
    if (successRedirect) router.push(successRedirect);
    else router.refresh();
  }, [pushToast, router, successRedirect]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.querySelector<HTMLInputElement>("input")?.focus();

    function onEscape(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") close();
    }
    document.addEventListener("keydown", onEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onEscape);
      triggerRef.current?.focus();
    };
  }, [open, close]);

  function keepFocusInside(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== "Tab") return;
    const controls = dialogRef.current?.querySelectorAll<HTMLElement>(
      'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
    );
    if (!controls?.length) return;
    const first = controls[0];
    const last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function closeFromBackdrop(event: MouseEvent<HTMLDivElement>) {
    if (event.target === event.currentTarget) close();
  }

  return (
    <>
      <button ref={triggerRef} className={triggerClass} type="button" onClick={() => setOpen(true)} aria-haspopup="dialog">
        {trigger}
      </button>
      {open && (
        <div className="product-form-dialog-backdrop fixed inset-0 z-[1200] grid place-items-center overflow-y-auto bg-black/50 p-3 backdrop-blur-sm sm:p-6 max-md:items-end max-md:p-2" onMouseDown={closeFromBackdrop}>
          <section
            ref={dialogRef}
            className="product-form-dialog relative flex max-h-[96dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-stone-200 bg-ivory shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-form-dialog-title"
            onKeyDown={keepFocusInside}
          >
            <header className="product-form-dialog-header sticky top-0 z-10 flex shrink-0 items-start justify-between gap-4 border-b border-stone-200 bg-ivory/95 px-5 py-4 backdrop-blur sm:px-7">
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-[.14em] text-sage">{eyebrow}</span>
                <h2 className="mt-1 text-xl font-semibold tracking-tight text-ink sm:text-2xl" id="product-form-dialog-title">{title}</h2>
                <p className="mt-1 text-sm text-muted">{description}</p>
              </div>
              <button className="grid size-9 shrink-0 place-items-center rounded-lg border border-stone-200 bg-white text-xl text-stone-600 transition hover:bg-stone-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage" type="button" onClick={close} aria-label="Cerrar formulario">×</button>
            </header>
            <ProductForm key={product?.id ?? "nuevo"} product={product} suggestedCode={suggestedCode} categories={categories} onSuccess={handleSuccess} onCancel={close} />
          </section>
        </div>
      )}
    </>
  );
}

export function ProductCreateDialog({ suggestedCode, categories, successRedirect, triggerClass, triggerContent }: { suggestedCode: string; categories: ProductCategoryOption[]; successRedirect?: string; triggerClass?: string; triggerContent?: ReactNode }) {
  return (
    <ProductFormDialog
      suggestedCode={suggestedCode}
      categories={categories}
      trigger={triggerContent ?? <><span aria-hidden="true">+</span> Agregar producto</>}
      triggerClass={triggerClass ?? "add-user-button inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-sage px-4 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-walnut hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2"}
      eyebrow="Catálogo de productos"
      title="Agregar producto"
      description="Completa los datos del mueble, sus colores, medidas e imagen."
      successRedirect={successRedirect}
    />
  );
}

export function ProductEditDialog({ product, categories, triggerClass = "inline-flex min-h-9 items-center justify-center rounded-md border border-stone-300 bg-white px-3 text-sm font-medium text-stone-700 transition hover:bg-stone-50" }: { product: ProductFormValues; categories: ProductCategoryOption[]; triggerClass?: string }) {
  return (
    <ProductFormDialog
      product={product}
      categories={categories}
      trigger="Editar"
      triggerClass={triggerClass}
      eyebrow="Catálogo de productos"
      title="Editar producto"
      description={`Actualiza los datos de ${product.nombre}.`}
    />
  );
}
