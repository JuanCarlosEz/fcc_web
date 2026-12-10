"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { getClientPurchaseHistoryAction, type ClientPurchaseHistoryItem } from "@/app/clientes/actions";
import { ClientEditDialog } from "@/components/client-create-dialog";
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

export function ClientDetailsDialog({ client, onClose, onDelete }: { client: ClientDetailsValues; onClose: () => void; onDelete: (client: ClientDetailsValues) => void }) {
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
      if (event.key === "Escape" && !document.querySelector(".client-create-dialog")) onClose();
    }
    document.addEventListener("keydown", onEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onEscape);
    };
  }, [onClose]);

  function keepFocusInside(event: KeyboardEvent<HTMLElement>) {
    if (document.querySelector(".client-create-dialog") || event.key !== "Tab") return;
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

  return (
    <div className="action-dialog-backdrop fixed inset-0 z-[1200] grid place-items-center overflow-y-auto bg-black/50 p-3 backdrop-blur-sm sm:p-6 max-sm:items-end max-sm:p-2" onMouseDown={closeFromBackdrop}>
      <section ref={dialogRef} className="action-dialog action-dialog-wide flex max-h-[94dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-stone-200 bg-ivory shadow-2xl" role="dialog" aria-modal="true" aria-labelledby="client-details-title" onKeyDown={keepFocusInside}>
        <header className="action-dialog-header flex items-start justify-between gap-4 border-b border-stone-200 px-5 py-4 sm:px-7">
          <div className="min-w-0"><span className="client-create-eyebrow text-[10px] font-bold uppercase tracking-[.14em] text-sage">Directorio de clientes</span><h2 className="mt-1 break-words text-xl font-semibold tracking-tight text-ink sm:text-2xl" id="client-details-title">{client.nombreRazonSocial}</h2><p className="mt-1 text-sm text-muted">Información del cliente y compras registradas.</p></div>
          <div className="action-dialog-header-actions flex shrink-0 items-center gap-2">
            <details className="client-detail-menu relative" onClick={(event) => {
              const target = event.target;
              if (target instanceof Element && target.closest("[data-menu-action]")) event.currentTarget.open = false;
            }}>
              <summary className="grid size-9 cursor-pointer list-none place-items-center rounded-lg border border-stone-200 bg-white text-xl text-stone-600 hover:bg-stone-50" aria-label={`Más acciones para ${client.nombreRazonSocial}`} title="Más acciones"><span aria-hidden="true">⋮</span></summary>
              <div className="absolute right-0 top-11 z-20 grid min-w-36 gap-1 rounded-lg border border-stone-200 bg-white p-1.5 shadow-lg" role="menu">
                <ClientEditDialog client={client} triggerClass="inline-flex min-h-9 items-center rounded-md px-3 text-left text-sm text-stone-700 hover:bg-stone-100" />
                <button className="inline-flex min-h-9 items-center rounded-md px-3 text-left text-sm text-red-700 hover:bg-red-50" data-menu-action type="button" role="menuitem" onClick={() => onDelete(client)}>Eliminar</button>
              </div>
            </details>
            <button className="client-create-close grid size-9 place-items-center rounded-lg border border-stone-200 bg-white text-xl text-stone-600 transition hover:bg-stone-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage" type="button" onClick={onClose} aria-label="Cerrar ficha del cliente">×</button>
          </div>
        </header>
        <div className="action-dialog-body client-details-body grid min-h-0 gap-6 overflow-y-auto p-5 sm:p-7">
          <section className="client-detail-info grid grid-cols-1 gap-3 sm:grid-cols-2" aria-label="Información del cliente">
            <div className="grid gap-1 rounded-lg border border-stone-200 bg-white p-4"><span className="text-xs font-medium text-muted">Documento</span><strong className="text-sm text-ink">{clientDocumentLabel(client.tipoDocumento)}: {client.numeroDocumento}</strong></div>
            <div className="grid gap-1 rounded-lg border border-stone-200 bg-white p-4"><span className="text-xs font-medium text-muted">Teléfono</span><strong className="text-sm text-ink">{client.telefono}</strong></div>
          </section>
          <section className="client-detail-purchases grid content-start gap-4" aria-labelledby="client-purchases-title">
            <header className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="text-base font-semibold text-ink" id="client-purchases-title">Historial de compras</h3><p className="mt-1 text-sm text-muted">Ventas y comprobantes asociados a este cliente.</p></div>
              {!loading && !error && <div className="inline-flex items-baseline gap-1 rounded-full bg-sage/10 px-3 py-1 text-sage"><strong className="text-base">{purchases?.length ?? 0}</strong><span className="text-xs">{purchases?.length === 1 ? "compra" : "compras"}</span></div>}
            </header>
            {!loading && !error && purchases && purchases.length > 0 && <p className="client-detail-total flex items-center justify-between rounded-lg bg-stone-100 px-4 py-3 text-sm text-stone-600">Total comprado <strong className="text-base text-ink">S/ {totalComprado.toFixed(2)}</strong></p>}
            {loading ? <div className="client-history-loading flex items-center gap-3 rounded-lg border border-stone-200 bg-white p-5 text-sm text-muted" role="status"><span className="loading-spinner size-4 animate-spin rounded-full border-2 border-stone-200 border-t-sage" /> Cargando historial de compras…</div> : error ? <p className="client-history-error rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800" role="alert">{error}</p> : !purchases?.length ? <div className="clients-empty-state rounded-xl border border-dashed border-stone-300 bg-white p-6 text-center"><strong className="text-sm text-ink">Este cliente aún no tiene compras.</strong><p className="mt-1 text-sm text-muted">Cuando registres una venta asociada, aparecerá aquí.</p></div> : (
              <div className="client-purchase-history grid gap-3">
                {purchases.map((sale) => (
                  <article className="client-purchase-card overflow-hidden rounded-xl border border-stone-200 bg-white" key={sale.id}>
                    <header className="client-purchase-header flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 bg-stone-50 px-4 py-3">
                      <div className="flex flex-wrap items-center gap-2"><strong className="font-mono text-sm text-ink">{sale.codigo}</strong><span className="rounded-full bg-sage/10 px-2.5 py-1 text-xs font-medium text-sage">{receiptLabels[sale.tipoComprobante] ?? sale.tipoComprobante}</span></div>
                      <time className="text-xs text-muted" dateTime={sale.creadoEn}>{new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Lima" }).format(new Date(sale.creadoEn))}</time>
                    </header>
                    <ul className="client-purchase-items m-0 grid list-none gap-2 px-4 py-3">
                      {sale.detalles.map((item, index) => <li className="flex flex-wrap items-center justify-between gap-2 text-sm text-stone-700" key={`${sale.id}-${item.codigoProducto}-${index}`}><span>{item.nombreProducto} <small className="text-xs text-muted">({item.codigoProducto}) × {item.cantidad}</small></span><strong className="text-ink">S/ {item.total}</strong></li>)}
                    </ul>
                    <footer className="client-purchase-footer flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 px-4 py-3">
                      <span className="text-xs text-muted">Atendió: {sale.vendedor}</span><strong className="text-sm text-ink">Total: S/ {sale.total}</strong>
                      <div className="flex flex-wrap gap-2"><Link className="inline-flex min-h-9 items-center rounded-md border border-stone-300 bg-white px-3 text-xs font-medium text-stone-700 transition hover:bg-stone-50" href={`/ventas/${sale.id}`}>Ver comprobante</Link><a className="inline-flex min-h-9 items-center rounded-md bg-sage px-3 text-xs font-medium text-white transition hover:bg-walnut" href={`/ventas/${sale.id}/comprobante`}>Descargar</a></div>
                    </footer>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </section>
    </div>
  );
}
