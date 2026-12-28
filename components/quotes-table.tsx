"use client";

import { useCallback, useRef, useState } from "react";
import { Calendar, ChevronDown, CircleCheck, Search, Store, X } from "lucide-react";

const field = "h-10 w-full min-w-0 rounded-lg border border-[#d5dae0] bg-white text-[13px] text-ink shadow-[0_1px_2px_rgba(16,24,40,.04)] outline-none transition placeholder:text-[#8b9298] hover:border-[#bfc6ce] focus:border-sage focus:ring-2 focus:ring-sage/20";
const icon = "pointer-events-none absolute left-3 top-1/2 z-10 size-4 -translate-y-1/2 text-[#8b9298]";
const chevron = "pointer-events-none absolute right-3 top-1/2 z-10 size-4 -translate-y-1/2 text-[#8b9298]";
import { QuoteViewDialog } from "@/components/quote-view-dialog";
import { quoteBadge } from "@/lib/quote-status";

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
const limaDay = (value: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima" }).format(new Date(value));
const showDay = (value: string) => limaDay(value).split("-").reverse().join("/");
const typeLabel = (tipo: QuoteListItem["tipo"]) => (tipo === "TIENDA" ? "En tienda" : "A medida");
const detail = (quote: QuoteListItem) => quote.detalles.map((line) => `${line.nombreProducto} × ${line.cantidad}`).join(", ");
const badge = quoteBadge;

export function QuotesTable({ quotes }: { quotes: QuoteListItem[] }) {
  const [selectedQuoteId, setSelectedQuoteId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [tipo, setTipo] = useState("");
  const [estado, setEstado] = useState("");
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");
  const [showDates, setShowDates] = useState(false);
  const hasFilters = Boolean(search || tipo || estado || desde || hasta);
  const clearFilters = () => { setSearch(""); setTipo(""); setEstado(""); setDesde(""); setHasta(""); setShowDates(false); };
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const closeDialog = useCallback(() => {
    setSelectedQuoteId(null);
    window.requestAnimationFrame(() => returnFocusRef.current?.focus());
  }, []);
  const selectedQuote = selectedQuoteId ? quotes.find((quote) => quote.id === selectedQuoteId) : null;
  const term = search.trim().toLowerCase();
  const filtered = quotes.filter((quote) =>
    (!term || `${quote.codigo} ${quote.cliente}`.toLowerCase().includes(term)) &&
    (!tipo || quote.tipo === tipo) &&
    (!estado || quote.estado === estado) &&
    (!desde || limaDay(quote.creadoEn) >= desde) &&
    (!hasta || limaDay(quote.creadoEn) <= hasta));
  const open = (id: string, element: HTMLElement) => { returnFocusRef.current = element; setSelectedQuoteId(id); };

  return (
    <div className="quotes-page grid min-w-0 gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full lg:w-auto lg:flex-1">
          <Search className={icon} aria-hidden="true" />
          <input className={`${field} pl-9! pr-3`} type="search" aria-label="Buscar" placeholder="Buscar por código o cliente..." value={search} onChange={(event) => setSearch(event.target.value)} />
        </div>
        <div className="relative w-full sm:w-auto sm:flex-1 lg:w-52 lg:flex-none">
          <Store className={icon} aria-hidden="true" />
          <select className={`${field} text-[#4b5259] pl-9! pr-9!`} aria-label="Tipo" value={tipo} onChange={(event) => setTipo(event.target.value)}>
            <option value="">Todos los tipos</option>
            <option value="TIENDA">En tienda</option>
            <option value="PEDIDO">A medida</option>
          </select>
          <ChevronDown className={chevron} aria-hidden="true" />
        </div>
        <div className="relative w-full sm:w-auto sm:flex-1 lg:w-52 lg:flex-none">
          <CircleCheck className={icon} aria-hidden="true" />
          <select className={`${field} text-[#4b5259] pl-9! pr-9!`} aria-label="Estado" value={estado} onChange={(event) => setEstado(event.target.value)}>
            <option value="">Todos los estados</option>
            {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <ChevronDown className={chevron} aria-hidden="true" />
        </div>
        <button type="button" aria-expanded={showDates} onClick={() => setShowDates((value) => !value)} className={`inline-flex h-10 items-center gap-2 rounded-lg border bg-white px-3 text-[13px] font-medium text-[#4b5259] shadow-[0_1px_2px_rgba(16,24,40,.04)] hover:border-[#bfc6ce] hover:bg-[#f8f9fa] ${showDates || desde || hasta ? "border-sage" : "border-[#d5dae0]"}`}>
          <Calendar className="size-4 text-[#8b9298]" aria-hidden="true" /> Fechas
        </button>
        {hasFilters && <button type="button" onClick={clearFilters} className="inline-flex h-10 shrink-0 items-center justify-center gap-1 rounded-lg border-0 bg-transparent px-2.5 text-xs font-semibold text-sage transition-colors hover:bg-sage/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage"><X className="size-4" aria-hidden="true" /> Limpiar</button>}
        <span className="ml-auto text-xs font-medium tabular-nums text-[#6b7280] lg:ml-0">{filtered.length} de {quotes.length}</span>
        {showDates && (
          <div className="grid w-full grid-cols-1 gap-2 sm:grid-cols-2">
            <label className="flex items-center gap-2 text-xs text-muted">Desde<input className={`${field} px-3`} type="date" value={desde} onChange={(event) => setDesde(event.target.value)} /></label>
            <label className="flex items-center gap-2 text-xs text-muted">Hasta<input className={`${field} px-3`} type="date" value={hasta} onChange={(event) => setHasta(event.target.value)} /></label>
          </div>
        )}
      </div>

      {!filtered.length && <p className="m-0 rounded-card border border-dashed border-line bg-white p-8 text-center text-sm text-muted">No hay cotizaciones para mostrar.</p>}

      <ul className="m-0 grid list-none gap-2 p-0 sm:grid-cols-2 lg:hidden">
        {filtered.map((quote) => (
          <li key={quote.id}>
            <button type="button" className="grid h-full w-full content-start gap-2 rounded-card border border-line bg-white p-4 text-left shadow-card" onClick={(event) => open(quote.id, event.currentTarget)}>
              <span className="flex items-center justify-between gap-2"><strong className="text-sm text-ink">{quote.codigo}</strong><span className={badge(quote.estado)}>{statusLabels[quote.estado] ?? quote.estado}</span></span>
              <span className="text-[13px] font-semibold text-ink">{quote.cliente}</span>
              <span className="text-xs text-muted">{detail(quote)}</span>
              <span className="flex justify-between gap-2 text-xs text-muted"><span>{showDay(quote.creadoEn)} · {typeLabel(quote.tipo)}</span><strong className="text-sm text-sage">S/ {quote.total}</strong></span>
            </button>
          </li>
        ))}
      </ul>

      {filtered.length > 0 && (
        <div className="hidden overflow-x-auto rounded-card border border-line bg-white shadow-card lg:block">
          <table className="w-full border-collapse text-left text-[13px]">
            <thead><tr className="border-b border-line bg-[#f8f9fa] text-[11px] uppercase tracking-[.08em] text-muted">{["Código / fecha", "Cliente", "Tipo", "Detalle", "Total", "Estado"].map((heading) => <th className="px-4 py-2.5 font-semibold" scope="col" key={heading}>{heading}</th>)}</tr></thead>
            <tbody>
              {filtered.map((quote) => (
                <tr
                  key={quote.id}
                  tabIndex={0}
                  aria-haspopup="dialog"
                  aria-label={`Ver cotización ${quote.codigo} de ${quote.cliente}`}
                  className="cursor-pointer border-b border-line/70 text-ink/80 last:border-0 hover:bg-[#f8f9fa] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sage"
                  onClick={(event) => open(quote.id, event.currentTarget)}
                  onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); open(quote.id, event.currentTarget); } }}
                >
                  <td className="whitespace-nowrap px-4 py-3"><strong className="block text-ink">{quote.codigo}</strong><small className="text-xs text-muted">{showDay(quote.creadoEn)}</small></td>
                  <td className="px-4 py-3 font-medium text-ink">{quote.cliente}</td>
                  <td className="whitespace-nowrap px-4 py-3">{typeLabel(quote.tipo)}</td>
                  <td className="px-4 py-3 text-xs text-muted">{detail(quote)}</td>
                  <td className="whitespace-nowrap px-4 py-3 font-semibold text-ink">S/ {quote.total}</td>
                  <td className="px-4 py-3"><span className={badge(quote.estado)}>{statusLabels[quote.estado] ?? quote.estado}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {selectedQuote && <QuoteViewDialog key={`${selectedQuote.id}-${selectedQuote.estado}`} quoteId={selectedQuote.id} codigo={selectedQuote.codigo} open onClose={closeDialog} />}
    </div>
  );
}