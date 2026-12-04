"use client";

import { useCallback, useRef, useState } from "react";
import { QuoteViewDialog } from "@/components/quote-view-dialog";

type QuoteListItem = {
  id: string;
  codigo: string;
  creadoEn: string;
  cliente: string;
  tipo: "TIENDA" | "PEDIDO";
  detalles: { nombreProducto: string; cantidad: number }[];
  total: string;
  estado: string;
};

const statusLabels: Record<string, string> = { ELABORADA: "Elaborada", ACEPTADA: "Aceptada", CONVERTIDA: "Convertida", RECHAZADA: "Rechazada" };

export function QuotesTable({ quotes }: { quotes: QuoteListItem[] }) {
  const [selectedQuoteId, setSelectedQuoteId] = useState<string | null>(null);
  const returnFocusRef = useRef<HTMLTableRowElement | null>(null);
  const closeDialog = useCallback(() => {
    setSelectedQuoteId(null);
    window.requestAnimationFrame(() => returnFocusRef.current?.focus());
  }, []);
  const selectedQuote = selectedQuoteId ? quotes.find((quote) => quote.id === selectedQuoteId) : null;

  return (
    <>
      <table className="w-full min-w-[780px] border-collapse text-left">
        <thead><tr className="border-b border-stone-200 bg-stone-50 text-[10px] uppercase tracking-wider text-muted"><th className="px-4 py-3 font-semibold" scope="col">Código / fecha</th><th className="px-4 py-3 font-semibold" scope="col">Cliente</th><th className="px-4 py-3 font-semibold" scope="col">Tipo</th><th className="px-4 py-3 font-semibold" scope="col">Detalle</th><th className="px-4 py-3 font-semibold" scope="col">Total</th><th className="px-4 py-3 font-semibold" scope="col">Estado</th></tr></thead>
        <tbody>
          {quotes.map((quote) => (
            <tr
              key={quote.id}
              className="cursor-pointer border-b border-stone-100 text-sm text-stone-700 transition-colors last:border-0 hover:bg-sage/5 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sage"
              tabIndex={0}
              aria-haspopup="dialog"
              aria-label={`Ver cotización ${quote.codigo} de ${quote.cliente}`}
              onClick={(event) => { returnFocusRef.current = event.currentTarget; setSelectedQuoteId(quote.id); }}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  returnFocusRef.current = event.currentTarget;
                  setSelectedQuoteId(quote.id);
                }
              }}
            >
              <td className="px-4 py-3 align-middle" data-label="Código / fecha"><strong className="block font-semibold text-ink">{quote.codigo}</strong><small className="mt-1 block text-xs text-muted">{new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeZone: "America/Lima" }).format(new Date(quote.creadoEn))}</small></td>
              <td className="max-w-56 px-4 py-3 align-middle font-medium text-ink" data-label="Cliente">{quote.cliente}</td>
              <td className="px-4 py-3 align-middle" data-label="Tipo">{quote.tipo === "TIENDA" ? "En tienda" : "A medida"}</td>
              <td className="max-w-64 px-4 py-3 align-middle text-xs text-muted" data-label="Detalle">{quote.detalles.map((line) => `${line.nombreProducto} × ${line.cantidad}`).join(", ")}</td>
              <td className="whitespace-nowrap px-4 py-3 align-middle font-semibold text-ink" data-label="Total">S/ {quote.total}</td>
              <td className="px-4 py-3 align-middle" data-label="Estado"><span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${quote.estado === "ACEPTADA" ? "bg-amber-100 text-amber-800" : quote.estado === "CONVERTIDA" ? "bg-emerald-100 text-emerald-800" : quote.estado === "RECHAZADA" ? "bg-red-100 text-red-800" : "bg-sky-100 text-sky-800"}`}>{statusLabels[quote.estado] ?? quote.estado}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
      {selectedQuote && <QuoteViewDialog key={`${selectedQuote.id}-${selectedQuote.estado}`} quoteId={selectedQuote.id} codigo={selectedQuote.codigo} open onClose={closeDialog} />}
    </>
  );
}
