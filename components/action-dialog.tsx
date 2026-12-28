"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { useToast } from "@/components/toast-provider";

export type DialogActions = { close: () => void; success: (message: string) => void };

export function ActionDialog({ trigger, triggerClass, eyebrow, title, description, size = "wide", headerAction, open: controlledOpen, onOpenChange, successRedirect, children }: {
  trigger?: ReactNode;
  triggerClass?: string;
  eyebrow: string;
  title: string;
  description: string;
  size?: "wide" | "receipt";
  headerAction?: ReactNode | ((actions: DialogActions) => ReactNode);
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  successRedirect?: string;
  children: (actions: DialogActions) => ReactNode;
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const dialogRef = useRef<HTMLElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const router = useRouter();
  const pushToast = useToast();
  const setOpen = useCallback((nextOpen: boolean) => {
    if (controlledOpen === undefined) setInternalOpen(nextOpen);
    onOpenChange?.(nextOpen);
  }, [controlledOpen, onOpenChange]);
  const close = useCallback(() => setOpen(false), [setOpen]);
  const success = useCallback((message: string) => {
    pushToast("success", message);
    setOpen(false);
    if (successRedirect) router.push(successRedirect);
    else router.refresh();
  }, [pushToast, router, setOpen, successRedirect]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (size === "receipt") document.body.classList.add("printing-receipt-modal");
    const firstControl = dialogRef.current?.querySelector<HTMLElement>("input, button, select, a[href]");
    if (firstControl) firstControl.focus();
    else dialogRef.current?.focus();
    function onEscape(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") close();
    }
    document.addEventListener("keydown", onEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      if (size === "receipt") document.body.classList.remove("printing-receipt-modal");
      document.removeEventListener("keydown", onEscape);
      triggerRef.current?.focus();
    };
  }, [open, close, size]);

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
      {trigger !== undefined && trigger !== null && <button ref={triggerRef} type="button" className={triggerClass} onClick={() => setOpen(true)} aria-haspopup="dialog">{trigger}</button>}
      {open && (
        <div className="action-dialog-backdrop fixed inset-0 z-[1200] grid place-items-center overflow-y-auto bg-black/50 p-3 backdrop-blur-sm sm:p-6 max-sm:items-end max-sm:p-2" data-stop-row-events onClick={(event) => event.stopPropagation()} onMouseDown={closeFromBackdrop}>
          <section
            ref={dialogRef}
            className={`action-dialog flex max-h-[94dvh] w-full flex-col overflow-hidden rounded-xl border border-line bg-white shadow-2xl ${size === "receipt" ? "action-dialog-receipt max-w-[960px]" : "max-w-5xl"}`}
            role="dialog"
            aria-modal="true"
            tabIndex={-1}
            aria-labelledby="action-dialog-title"
            onKeyDown={keepFocusInside}
          >
            <header className="action-dialog-header relative z-10 flex shrink-0 items-center justify-between gap-3 border-b border-line bg-white px-4 py-2.5 sm:px-5">
              <div className="min-w-0">
                {eyebrow && <span className="text-[10px] font-bold uppercase tracking-[.14em] text-sage">{eyebrow}</span>}
                <h2 className="m-0 truncate text-base font-semibold tracking-tight text-ink" id="action-dialog-title">{title}</h2>
                {description && <p className="m-0 truncate text-xs text-muted">{description}</p>}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {typeof headerAction === "function" ? headerAction({ close, success }) : headerAction}
                <button className="grid size-8 shrink-0 place-items-center rounded-lg border-0 bg-transparent text-muted transition-colors hover:bg-[#f3f4f6] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage" type="button" onClick={close} aria-label="Cerrar ventana">
                  <X className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>
            </header>
            <div className="action-dialog-body min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-4">{children({ close, success })}</div>
          </section>
        </div>
      )}
    </>
  );
}
