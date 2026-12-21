"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { ClientForm } from "@/components/client-form";
import { useToast } from "@/components/toast-provider";

type ClientValues = {
  id: string;
  nombreRazonSocial: string;
  tipoDocumento: "DNI" | "RUC" | "CARNET_EXTRANJERIA";
  numeroDocumento: string;
  telefono: string;
};

function ClientFormDialog({ client, trigger, triggerClass, title, description, successRedirect }: {
  client?: ClientValues;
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
      'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), [tabindex]:not([tabindex="-1"])',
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
      <button ref={triggerRef} className={triggerClass} data-menu-action type="button" onClick={() => setOpen(true)} aria-haspopup="dialog">
        {trigger}
      </button>
      {open && (
        <div className="fixed inset-0 z-[1300] grid place-items-center overflow-y-auto bg-black/45 p-3 backdrop-blur-sm sm:p-6 max-sm:items-end max-sm:p-2" onMouseDown={closeFromBackdrop}>
          <section
            ref={dialogRef}
            className="client-create-dialog relative max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-line bg-ivory shadow-[0_18px_50px_rgba(28,36,40,.2)]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="client-create-dialog-title"
            onKeyDown={keepFocusInside}
          >
            <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-ivory/95 px-5 py-3.5 backdrop-blur">
              <div className="min-w-0">
                <h2 className="m-0 text-base font-semibold tracking-tight text-ink" id="client-create-dialog-title">{title}</h2>
                <p className="m-0 mt-0.5 truncate text-xs text-muted">{description}</p>
              </div>
              <button className="grid size-9 shrink-0 place-items-center rounded-lg text-muted transition-colors hover:bg-fresno hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage" type="button" onClick={close} aria-label="Cerrar formulario">
                <X className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </header>
            <ClientForm key={client?.id ?? "nuevo"} client={client} onSuccess={handleSuccess} onCancel={close} />
          </section>
        </div>
      )}
    </>
  );
}

export function ClientCreateDialog({ triggerClass, triggerContent, successRedirect }: { triggerClass?: string; triggerContent?: ReactNode; successRedirect?: string }) {
  return (
    <ClientFormDialog
      trigger={triggerContent ?? <><span aria-hidden="true">+</span> Agregar cliente</>}
      triggerClass={triggerClass ?? "inline-flex min-h-10 items-center justify-center gap-2 rounded-[9px] bg-sage px-4 text-[13px] font-semibold text-white shadow-sm transition-colors hover:bg-sage-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2"}
      title="Agregar cliente"
      description="Completa los datos para registrarlo."
      successRedirect={successRedirect}
    />
  );
}

export function ClientEditDialog({ client, triggerClass = "inline-flex min-h-9 items-center justify-center rounded-lg border border-line bg-ivory px-3 text-sm font-medium text-ink transition hover:bg-fresno", triggerContent = "Editar" }: { client: ClientValues; triggerClass?: string; triggerContent?: ReactNode }) {
  return (
    <ClientFormDialog
      client={client}
      trigger={triggerContent}
      triggerClass={triggerClass}
      title="Editar cliente"
      description={client.nombreRazonSocial}
    />
  );
}