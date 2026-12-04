"use client";

import { useEffect, useRef, type KeyboardEvent, type MouseEvent } from "react";

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  pending?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function ConfirmDialog({ open, title, description, confirmLabel, pending = false, onCancel, onConfirm }: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    cancelRef.current?.focus();
    function onEscape(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape" && !pending) onCancel();
    }
    document.addEventListener("keydown", onEscape);
    return () => document.removeEventListener("keydown", onEscape);
  }, [open, pending, onCancel]);

  function keepFocusInside(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== "Tab") return;
    const controls = dialogRef.current?.querySelectorAll<HTMLElement>('button:not(:disabled), [href], input:not(:disabled), [tabindex]:not([tabindex="-1"])');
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
    if (event.target === event.currentTarget && !pending) onCancel();
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[1300] grid place-items-center bg-black/50 p-3 backdrop-blur-sm sm:p-5" onMouseDown={closeFromBackdrop}>
      <section ref={dialogRef} className="grid w-full max-w-md grid-cols-[2.5rem_minmax(0,1fr)] gap-4 rounded-2xl border border-stone-200 bg-ivory p-5 shadow-2xl sm:p-6" role="dialog" aria-modal="true" aria-labelledby="confirm-dialog-title" aria-describedby="confirm-dialog-description" onKeyDown={keepFocusInside}>
        <span className="grid size-10 place-items-center rounded-full bg-red-50 text-lg font-extrabold text-red-700" aria-hidden="true">!</span>
        <div className="self-center">
          <h2 className="text-base font-semibold text-ink" id="confirm-dialog-title">{title}</h2>
          <p className="mt-1 text-sm leading-5 text-muted" id="confirm-dialog-description">{description}</p>
        </div>
        <div className="col-span-full mt-1 flex justify-end gap-2 border-t border-stone-100 pt-4">
          <button ref={cancelRef} className="inline-flex min-h-10 min-w-24 items-center justify-center rounded-lg border border-stone-300 bg-white px-4 text-sm font-medium text-stone-700 transition hover:bg-stone-50 disabled:opacity-50" type="button" onClick={onCancel} disabled={pending}>Cancelar</button>
          <button className="inline-flex min-h-10 min-w-24 items-center justify-center rounded-lg bg-red-700 px-4 text-sm font-semibold text-white transition hover:bg-red-800 disabled:cursor-wait disabled:opacity-60" type="button" onClick={onConfirm} disabled={pending}>
            {pending ? "Eliminando…" : confirmLabel}
          </button>
        </div>
      </section>
    </div>
  );
}
