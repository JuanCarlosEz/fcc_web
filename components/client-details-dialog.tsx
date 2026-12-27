"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { Download, FileText, Phone, X } from "lucide-react";
import { getClientPurchaseHistoryAction, type ClientPurchaseHistoryItem } from "@/app/clientes/actions";
import { clientDocumentLabel } from "@/lib/client-document";

export type ClientDetailsValues = {
  id: string;
  nombreRazonSocial: string;
  tipoDocumento: "DNI" | "RUC" | "CARNET_EXTRANJERIA";
  numeroDocumento: string;
  telefono: string;
};

const receiptLabels: Record<string, string> = {
  NOTA_VENTA: "Nota de venta",
  BOLETA: "Boleta",
  FACTURA: "Factura",
};

export function ClientDetailsDialog({ client, onClose }: { client: ClientDetailsValues; onClose: () => void }) {
  const dialogRef = useRef<HTMLElement>(null);
  const [purchases, setPurchases] = useState<ClientPurchaseHistoryItem[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    void getClientPurchaseHistoryAction(client.id).then((result) => {
      if (!active) return;
      if (result.ok) setPurchases(result.purchases);
      else setError(result.message);
      setLoading(false);
    }).catch(() => {
      if (!active) return;
      setError("No se pudo cargar el historial de compras. Inténtalo nuevamente.");
      setLoading(false);
    });
    return () => { active = false; };
  }, [client.id]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.querySelector<HTMLElement>("button, a[href]")?.focus();
    function onEscape(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onEscape);
    };
  }, [onClose]);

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
    if (event.target === event.currentTarget) onClose();
  }

  const totalComprado = (purchases ?? []).reduce((sum, sale) => sum + Number(sale.total), 0);
  const hasHistory = !loading && !error && purchases && purchases.length > 0;

  return (
    <div className="fixed inset-0 z-[1200] grid place-items-center overflow-y-auto bg-black/45 p-3 backdrop-blur-sm sm:p-6 max-sm:items-end max-sm:p-2" onMouseDown={closeFromBackdrop}>
      <section ref={dialogRef} className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-line bg-ivory shadow-[0_18px_50px_rgba(28,36,40,.2)]" role="dialog" aria-modal="true" aria-labelledby="client-details-title" onKeyDown={keepFocusInside}>
        <header className="flex items-center gap-3 border-b border-line px-5 py-3.5">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-sage/10 text-base font-semibold text-sage ring-1 ring-sage/15" aria-hidden="true">{client.nombreRazonSocial.trim().charAt(0).toUpperCase()}</span>
          <div className="min-w-0 flex-1">
            <h2 className="m-0 truncate text-base font-semibold tracking-tight text-ink" id="client-details-title">{client.nombreRazonSocial}</h2>
            <p className="m-0 mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="rounded-full bg-sage/10 px-2 py-0.5 text-[11px] font-semibold text-sage">{clientDocumentLabel(client.tipoDocumento)}</span>
                <span className="tabular-nums">{client.numeroDocumento}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-nums"><Phone className="size-3.5" strokeWidth={1.75} aria-hidden="true" />{client.telefono}</span>
            </p>
          </div>
          <button className="grid size-9 shrink-0 place-items-center rounded-lg text-muted transition-colors hover:bg-fresno hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage" type="button" onClick={onClose} aria-label="Cerrar ficha del cliente">
            <X className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </header>

        <div className="grid min-h-0 content-start gap-3 overflow-y-auto px-5 py-4">
          {hasHistory && (
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-fresno px-3.5 py-2.5">
                <p className="m-0 text-[11px] font-semibold uppercase tracking-[.08em] text-muted">Compras</p>
                <p className="m-0 text-lg font-semibold leading-tight text-ink tabular-nums">{purchases.length}</p>
              </div>
              <div className="rounded-xl bg-fresno px-3.5 py-2.5">
                <p className="m-0 text-[11px] font-semibold uppercase tracking-[.08em] text-muted">Total comprado</p>
                <p className="m-0 text-lg font-semibold leading-tight text-sage tabular-nums">S/ {totalComprado.toFixed(2)}</p>
              </div>
            </div>
          )}

          <h3 className="m-0 text-[13px] font-semibold text-ink">Historial de compras</h3>

          {loading ? (
            <div className="flex items-center gap-3 rounded-xl border border-line bg-white p-4 text-sm text-muted" role="status">
              <span className="size-4 animate-spin rounded-full border-2 border-line border-t-sage" /> Cargando historial…
            </div>
          ) : error ? (
            <p className="m-0 rounded-xl border border-mahogany/20 bg-mahogany/5 p-3 text-sm text-mahogany" role="alert">{error}</p>
          ) : !purchases?.length ? (
            <div className="grid place-items-center gap-1 rounded-xl border border-dashed border-line px-4 py-8 text-center">
              <strong className="text-sm font-semibold text-ink">Este cliente aún no tiene compras</strong>
              <p className="m-0 text-xs text-muted">Cuando registres una venta, aparecerá aquí.</p>
            </div>
          ) : (
            <div className="grid gap-2">
              {purchases.map((sale) => (
                <article className="overflow-hidden rounded-xl border border-line bg-white" key={sale.id}>
                  <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line/70 bg-fresno/60 px-3.5 py-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <strong className="font-mono text-[13px] font-semibold text-ink">{sale.codigo}</strong>
                      <span className="rounded-full bg-sage/10 px-2 py-0.5 text-[11px] font-semibold text-sage">{receiptLabels[sale.tipoComprobante] ?? sale.tipoComprobante}</span>
                    </div>
                    <time className="text-xs text-muted" dateTime={sale.creadoEn}>{new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Lima" }).format(new Date(sale.creadoEn))}</time>
                  </header>
                  <ul className="m-0 grid list-none gap-1 px-3.5 py-2.5">
                    {sale.detalles.map((item, index) => (
                      <li className="flex items-center justify-between gap-3 text-[13px] text-ink/80" key={`${sale.id}-${item.codigoProducto}-${index}`}>
                        <span className="min-w-0 truncate">{item.nombreProducto} <small className="text-xs text-muted">({item.codigoProducto}) × {item.cantidad}</small></span>
                        <strong className="shrink-0 font-semibold text-ink tabular-nums">S/ {item.total}</strong>
                      </li>
                    ))}
                  </ul>
                  <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-line/70 px-3.5 py-2">
                    <span className="text-xs text-muted">Atendió: {sale.vendedor}</span>
                    <div className="flex flex-wrap items-center gap-2">
                      <strong className="text-[13px] font-semibold text-ink tabular-nums">Total: S/ {sale.total}</strong>
                      <Link className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-line bg-ivory px-2.5 text-xs font-semibold text-ink no-underline transition-colors hover:bg-fresno" href={`/ventas/${sale.id}`}>
                        <FileText className="size-3.5" strokeWidth={1.75} aria-hidden="true" /> Comprobante
                      </Link>
                      <a className="inline-flex min-h-8 items-center gap-1.5 rounded-lg bg-sage px-2.5 text-xs font-semibold text-white no-underline transition-colors hover:bg-sage-dark" href={`/ventas/${sale.id}/comprobante`}>
                        <Download className="size-3.5" strokeWidth={1.75} aria-hidden="true" /> Descargar
                      </a>
                    </div>
                  </footer>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}