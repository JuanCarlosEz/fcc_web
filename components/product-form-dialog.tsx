"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { ProductForm, type ProductFormValues } from "@/components/product-form";
import { type ProductCategoryOption } from "@/components/product-category-manager";
import { useToast } from "@/components/toast-provider";

function ProductFormDialog({ product, suggestedCode, categories, trigger, triggerClass, title, description, successRedirect }: {
  product?: ProductFormValues;
  suggestedCode?: string;
  categories: ProductCategoryOption[];
  trigger: ReactNode;
  triggerClass: string;
  title: string;
  description: string;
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
    dialogRef.current?.querySelector<HTMLInputElement>("#nombre")?.focus();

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
        <div className="fixed inset-0 z-[1200] grid place-items-center overflow-y-auto bg-black/45 p-3 backdrop-blur-sm sm:p-6 max-md:items-end max-md:p-2" onMouseDown={closeFromBackdrop}>
          <section
            ref={dialogRef}
            className="relative flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-line bg-ivory shadow-[0_18px_50px_rgba(28,36,40,.2)]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-form-dialog-title"
            onKeyDown={keepFocusInside}
          >
            <header className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-5 py-3.5">
              <div className="min-w-0">
                <h2 className="m-0 text-base font-semibold tracking-tight text-ink" id="product-form-dialog-title">{title}</h2>
                <p className="m-0 mt-0.5 truncate text-xs text-muted">{description}</p>
              </div>
              <button className="grid size-9 shrink-0 place-items-center rounded-lg text-muted transition-colors hover:bg-[#f3f4f6] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage" type="button" onClick={close} aria-label="Cerrar formulario">
                <X className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
              </button>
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
      triggerClass={triggerClass ?? "inline-flex min-h-10 items-center justify-center gap-2 rounded-[9px] bg-sage px-4 text-[13px] font-semibold text-white shadow-sm transition-colors hover:bg-sage-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2"}
      title="Agregar producto"
      description="Datos del mueble, colores, medidas e imágenes."
      successRedirect={successRedirect}
    />
  );
}

export function ProductEditDialog({ product, categories, triggerClass = "inline-flex min-h-9 items-center justify-center rounded-[9px] border border-[#d5dae0] bg-white px-3 text-[13px] font-semibold text-ink transition-colors hover:bg-[#f3f4f6]", triggerContent = "Editar" }: { product: ProductFormValues; categories: ProductCategoryOption[]; triggerClass?: string; triggerContent?: ReactNode }) {
  return (
    <ProductFormDialog
      product={product}
      categories={categories}
      trigger={triggerContent}
      triggerClass={triggerClass}
      title="Editar producto"
      description={product.nombre}
    />
  );
}