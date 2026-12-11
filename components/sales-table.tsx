"use client";

import Link from "next/link";
import { useCallback, useRef, useState } from "react";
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

export function SalesTable({ sales, filters, isAdmin }: { sales: SaleRow[]; filters: { cliente: string; desde: string; hasta: string; periodo: string }; isAdmin: boolean }) {
  const hasFilters = Boolean(filters.cliente || filters.desde || filters.hasta || filters.periodo === "siempre");
  const clientParam = filters.cliente ? `cliente=${encodeURIComponent(filters.cliente)}&` : "";
  const [selectedSaleId, setSelectedSaleId] = useState<string | null>(null);
  const returnFocusRef = useRef<HTMLTableRowElement | null>(null);
  const rangeMenuRef = useRef<HTMLDetailsElement>(null);
  const closeRangeMenu = () => { if (rangeMenuRef.current) rangeMenuRef.current.open = false; };
  const closeDialog = useCallback(() => {
    setSelectedSaleId(null);
    window.requestAnimationFrame(() => returnFocusRef.current?.focus());
  }, []);
  const selectedSale = selectedSaleId ? sales.find((sale) => sale.id === selectedSaleId) : null;

  return (
    <>
      <form className="mb-3 grid grid-cols-1 items-end gap-3 rounded-xl border border-stone-200 bg-ivory p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-[minmax(220px,1.5fr)_repeat(2,minmax(150px,1fr))_auto]" method="get" action="/ventas" aria-label="Filtrar ventas">
        {filters.periodo === "siempre" && <input type="hidden" name="periodo" value="siempre" />}
        <label className="grid min-w-0 gap-1.5 text-xs font-semibold text-stone-600">Cliente<input className="h-10 w-full min-w-0 rounded-lg border border-stone-300 bg-white px-3 text-sm font-normal text-ink outline-none focus:border-sage focus:ring-2 focus:ring-sage/20" name="cliente" type="search" maxLength={120} placeholder="Nombre o razón social" defaultValue={filters.cliente} /></label>
        <label className="grid min-w-0 gap-1.5 text-xs font-semibold text-stone-600">Desde<input className="h-10 w-full min-w-0 rounded-lg border border-stone-300 bg-white px-3 text-sm font-normal text-ink outline-none focus:border-sage focus:ring-2 focus:ring-sage/20" name="desde" type="date" defaultValue={filters.desde} /></label>
        <label className="grid min-w-0 gap-1.5 text-xs font-semibold text-stone-600">Hasta<input className="h-10 w-full min-w-0 rounded-lg border border-stone-300 bg-white px-3 text-sm font-normal text-ink outline-none focus:border-sage focus:ring-2 focus:ring-sage/20" name="hasta" type="date" min={filters.desde || undefined} defaultValue={filters.hasta} /></label>
        <div className="flex flex-wrap items-center gap-3">
          <button className="min-h-10 rounded-lg bg-sage px-4 text-sm font-semibold text-white transition hover:bg-walnut" type="submit">Filtrar</button>
          {hasFilters && <Link className="text-sm font-semibold text-sage hover:underline" href="/ventas">Limpiar</Link>}
          <details className="relative" ref={rangeMenuRef}>
            <summary className="grid size-10 cursor-pointer list-none place-items-center rounded-lg border border-stone-300 bg-white text-xl font-bold leading-none text-ink transition hover:border-sage hover:bg-sage/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage [&::-webkit-details-marker]:hidden" aria-label="Opciones de rango de ventas" title="Opciones de rango de ventas"><span aria-hidden="true">⋮</span></summary>
            <div className="absolute right-0 z-30 mt-2 grid min-w-48 overflow-hidden rounded-xl border border-stone-200 bg-white p-1 shadow-xl">
              {isAdmin && <Link onClick={closeRangeMenu} className="rounded-lg px-3 py-2.5 text-sm text-ink hover:bg-sage/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage" href={`/ventas?${clientParam}periodo=hoy`}>Hoy</Link>}
              <Link onClick={closeRangeMenu} className="rounded-lg px-3 py-2.5 text-sm text-ink hover:bg-sage/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage" href={`/ventas?${clientParam}periodo=7dias`}>Últimos 7 días</Link>
              <Link onClick={closeRangeMenu} className="rounded-lg px-3 py-2.5 text-sm text-ink hover:bg-sage/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage" href={`/ventas?${clientParam}periodo=15dias`}>Últimos 15 días</Link>
              <Link onClick={closeRangeMenu} className="rounded-lg px-3 py-2.5 text-sm text-ink hover:bg-sage/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage" href={`/ventas?${clientParam}periodo=30dias`}>Últimos 30 días</Link>
              <Link onClick={closeRangeMenu} className="rounded-lg px-3 py-2.5 text-sm text-ink hover:bg-sage/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage" href={`/ventas?${clientParam}periodo=siempre`}>Desde siempre</Link>
            </div>
          </details>
        </div>
      </form>
      <p className="mb-3 text-sm text-muted" role="status">{sales.length} {sales.length === 1 ? "venta encontrada" : "ventas encontradas"}</p>
      {sales.length === 0 ? (
        <div className="rounded-xl border border-dashed border-stone-300 bg-ivory p-8 text-center">
          <strong className="text-sm font-semibold text-ink">{hasFilters ? "No se encontraron ventas con esos filtros." : "Aún no hay ventas registradas."}</strong>
          <p className="mb-0 mt-2 text-sm text-muted">{hasFilters ? "Prueba con otro cliente o rango de fechas." : "Usa “Registrar venta” para crear la primera."}</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-stone-200 bg-ivory shadow-sm">
          <table className="w-full min-w-[780px] table-fixed border-collapse text-left">
            <thead><tr className="border-b border-stone-200 bg-stone-50 text-[10px] uppercase tracking-wider text-muted"><th className="w-[16%] px-3 py-3 font-semibold">Código</th><th className="w-[13%] px-3 py-3 font-semibold">Fecha</th><th className="w-[27%] px-3 py-3 font-semibold">Cliente</th><th className="w-[14%] px-3 py-3 font-semibold">Comprobante</th><th className="w-[17%] px-3 py-3 font-semibold">Vendedor</th><th className="w-[13%] px-3 py-3 font-semibold">Total</th></tr></thead>
            <tbody>
              {sales.map((sale) => (
                <tr
                  key={sale.id}
                  className="cursor-pointer border-b border-stone-100 text-sm text-stone-700 transition-colors last:border-0 hover:bg-sage/5 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sage"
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
                  <td className="break-all px-3 py-3 align-middle font-mono text-xs text-muted" data-label="Código" title={sale.codigo}>{sale.codigo}</td>
                  <td className="whitespace-nowrap px-3 py-3 align-middle text-xs" data-label="Fecha">{sale.fechaDisplay}</td>
                  <td className="max-w-56 break-words px-3 py-3 align-middle font-medium text-ink" data-label="Cliente">{sale.cliente.nombreRazonSocial}</td>
                  <td className="px-3 py-3 align-middle" data-label="Comprobante">{receiptLabels[sale.tipoComprobante] ?? sale.tipoComprobante}</td>
                  <td className="max-w-40 break-words px-3 py-3 align-middle text-xs" data-label="Vendedor">{sale.vendedor}</td>
                  <td className="whitespace-nowrap px-3 py-3 align-middle font-semibold text-ink" data-label="Total">S/ {sale.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {selectedSale && <SaleViewDialog key={selectedSale.id} saleId={selectedSale.id} codigo={selectedSale.codigo} open onClose={closeDialog} />}
    </>
  );
}
