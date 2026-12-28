"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Calendar, CalendarClock, ChevronDown, Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { SaleViewDialog } from "@/components/sale-view-dialog";

type SaleRow = {
  id: string;
  codigo: string;
  tipoComprobante: string;
  total: string;
  creadoEn: string;
  fechaDisplay: string;
  cliente: { nombreRazonSocial: string };
  vendedor: string;
};

const receiptLabels: Record<string, string> = {
  NOTA_VENTA: "Nota de venta",
  BOLETA: "Boleta",
  FACTURA: "Factura",
};

const periodLabels: Record<string, string> = { hoy: "Hoy", "7dias": "Últimos 7 días", "15dias": "Últimos 15 días", "30dias": "Últimos 30 días", siempre: "Desde siempre" };

const iconPad = { paddingLeft: "2.25rem", paddingRight: "2.25rem" } as const;
const iconLeft = "pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8b9298]";
const iconRight = "pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-[#8b9298]";
const th = "px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[.08em] text-muted";

export function SalesTable({ sales, filters, isAdmin }: { sales: SaleRow[]; filters: { cliente: string; desde: string; hasta: string; periodo: string }; isAdmin: boolean }) {
  const hasFilters = Boolean(filters.cliente || filters.desde || filters.hasta || filters.periodo === "siempre");
  const [selectedSaleId, setSelectedSaleId] = useState<string | null>(null);
  const returnFocusRef = useRef<HTMLTableRowElement | null>(null);
  const router = useRouter();
  const [search, setSearch] = useState(filters.cliente);

  function apply(next: { cliente?: string; desde?: string; hasta?: string; periodo?: string }) {
    const cliente = next.cliente ?? search;
    const params = new URLSearchParams();
    if (cliente.trim()) params.set("cliente", cliente.trim());
    if (next.periodo) params.set("periodo", next.periodo);
    else {
      const desde = next.desde ?? filters.desde;
      const hasta = next.hasta ?? filters.hasta;
      if (desde) params.set("desde", desde);
      if (hasta) params.set("hasta", hasta);
      if (!desde && !hasta && filters.periodo === "siempre" && next.desde === undefined && next.hasta === undefined) params.set("periodo", "siempre");
    }
    const query = params.toString();
    router.push(query ? `/ventas?${query}` : "/ventas");
  }

  useEffect(() => {
    if (search.trim() === filters.cliente) return;
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams();
      if (search.trim()) params.set("cliente", search.trim());
      if (filters.periodo) params.set("periodo", filters.periodo);
      else {
        if (filters.desde) params.set("desde", filters.desde);
        if (filters.hasta) params.set("hasta", filters.hasta);
      }
      const query = params.toString();
      router.push(query ? `/ventas?${query}` : "/ventas");
    }, 500);
    return () => window.clearTimeout(timer);
  }, [search, filters.cliente, filters.periodo, filters.desde, filters.hasta, router]);
  const closeDialog = useCallback(() => {
    setSelectedSaleId(null);
    window.requestAnimationFrame(() => returnFocusRef.current?.focus());
  }, []);
  const selectedSale = selectedSaleId ? sales.find((sale) => sale.id === selectedSaleId) : null;
  const periods = [...(isAdmin ? ["hoy"] : []), "7dias", "15dias", "30dias", "siempre"];

  return (
    <div className="grid min-w-0 gap-3">
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center" role="search" aria-label="Filtrar ventas">
        <div className="relative min-w-0 flex-1">
          <label className="sr-only" htmlFor="ventas-buscar">Buscar cliente</label>
          <Search className={iconLeft} strokeWidth={1.75} aria-hidden="true" />
          <Input id="ventas-buscar" style={{ paddingLeft: "2.25rem" }} type="search" maxLength={120} placeholder="Buscar por cliente…" value={search} onChange={(event) => setSearch(event.target.value)} />
        </div>
        <div className="relative lg:w-48">
          <label className="sr-only" htmlFor="ventas-desde">Desde</label>
          <Calendar className={iconLeft} strokeWidth={1.75} aria-hidden="true" />
          <Input id="ventas-desde" style={{ paddingLeft: "2.25rem" }} type="date" title="Desde" value={filters.desde} onChange={(event) => apply({ desde: event.target.value })} />
        </div>
        <div className="relative lg:w-48">
          <label className="sr-only" htmlFor="ventas-hasta">Hasta</label>
          <CalendarClock className={iconLeft} strokeWidth={1.75} aria-hidden="true" />
          <Input id="ventas-hasta" style={{ paddingLeft: "2.25rem" }} type="date" title="Hasta" min={filters.desde || undefined} value={filters.hasta} onChange={(event) => apply({ hasta: event.target.value })} />
        </div>
        <div className="relative lg:w-52">
          <label className="sr-only" htmlFor="ventas-periodo">Periodo</label>
          <Calendar className={iconLeft} strokeWidth={1.75} aria-hidden="true" />
          <Select id="ventas-periodo" style={iconPad} value={filters.periodo} onChange={(event) => apply({ periodo: event.target.value })}>
            <option value="">Todos los periodos</option>
            {periods.map((period) => <option key={period} value={period}>{periodLabels[period]}</option>)}
          </Select>
          <ChevronDown className={iconRight} strokeWidth={1.75} aria-hidden="true" />
        </div>
        {hasFilters && (
        <button
          type="button"
          onClick={() => {
            setSearch("");
            router.push("/ventas");
          }}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-sage transition-colors hover:bg-sage/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage"
        >
          <X className="size-3.5" strokeWidth={2} aria-hidden="true" />
          Limpiar
        </button>
      )}
        <span className="shrink-0 px-1 text-xs font-medium tabular-nums text-[#6b7280]" role="status">{sales.length} {sales.length === 1 ? "venta" : "ventas"}</span>
      </div>

      {sales.length === 0 ? (
        <div className="grid place-items-center gap-1 rounded-card border border-dashed border-line bg-white px-6 py-10 text-center">
          <strong className="text-sm font-semibold text-ink">{hasFilters ? "No se encontraron ventas con esos filtros" : "Aún no hay ventas registradas"}</strong>
          <p className="m-0 text-xs text-muted">{hasFilters ? "Prueba con otro cliente o rango de fechas." : "Usa “Registrar venta” para crear la primera."}</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-card border border-line bg-white shadow-card">
          <table className="w-full min-w-[780px] border-collapse text-left">
            <thead><tr className="border-b border-line bg-[#f8f9fa]"><th className={th} scope="col">Código</th><th className={th} scope="col">Fecha</th><th className={th} scope="col">Cliente</th><th className={th} scope="col">Comprobante</th><th className={th} scope="col">Vendedor</th><th className={`${th} text-right`} scope="col">Total</th></tr></thead>
            <tbody>
              {sales.map((sale) => (
                <tr
                  key={sale.id}
                  className="cursor-pointer border-b border-line/70 text-[13px] text-ink/80 transition-colors last:border-0 hover:bg-[#f8f9fa] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sage"
                  tabIndex={0}
                  aria-haspopup="dialog"
                  aria-label={`Ver comprobante ${sale.codigo} de ${sale.cliente.nombreRazonSocial}`}
                  onClick={(event) => { returnFocusRef.current = event.currentTarget; setSelectedSaleId(sale.id); }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      returnFocusRef.current = event.currentTarget;
                      setSelectedSaleId(sale.id);
                    }
                  }}
                >
                  <td className="whitespace-nowrap px-4 py-2.5 align-middle font-mono text-xs text-muted" title={sale.codigo}>{sale.codigo}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 align-middle text-xs tabular-nums">{sale.fechaDisplay}</td>
                  <td className="px-4 py-2.5 align-middle">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#e6eef2] text-xs font-semibold text-sage" aria-hidden="true">{sale.cliente.nombreRazonSocial.trim().charAt(0).toUpperCase()}</span>
                      <span className="truncate font-semibold text-ink">{sale.cliente.nombreRazonSocial}</span>
                    </div>
                  </td>
                  <td className="px-4 py-2.5 align-middle"><span className="inline-flex whitespace-nowrap rounded-full bg-[#dfecf0] px-2.5 py-1 text-xs font-semibold text-sage">{receiptLabels[sale.tipoComprobante] ?? sale.tipoComprobante}</span></td>
                  <td className="px-4 py-2.5 align-middle text-xs">{sale.vendedor}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right align-middle font-semibold tabular-nums text-ink">S/ {sale.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {selectedSale && <SaleViewDialog key={selectedSale.id} saleId={selectedSale.id} codigo={selectedSale.codigo} open onClose={closeDialog} />}
    </div>
  );
}