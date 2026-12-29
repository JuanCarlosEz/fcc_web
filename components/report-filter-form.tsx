"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import type { ReportPeriod } from "@/lib/report-period";
import { getReportRange } from "@/lib/report-period";
import { FileSearch } from "lucide-react";

type ReportSubject = "ventas" | "cotizaciones" | "pedidos" | "caja";

export function ReportFilterForm({ subject, period, desde, hasta }: {
  subject: ReportSubject;
  period: ReportPeriod;
  desde: string;
  hasta: string;
}) {
  const [selectedPeriod, setSelectedPeriod] = useState(period);
  const [dateRange, setDateRange] = useState({ desde, hasta });
  const isManual = selectedPeriod === "manual";

  function handlePeriodChange(event: ChangeEvent<HTMLSelectElement>) {
    const nextPeriod = event.target.value as ReportPeriod;
    setSelectedPeriod(nextPeriod);
    if (nextPeriod !== "manual") {
      setDateRange((current) => {
        const range = getReportRange(nextPeriod, current.desde, current.hasta);
        return { desde: range.start, hasta: range.endInclusive };
      });
    }
  }

  function handleDateChange(event: ChangeEvent<HTMLInputElement>) {
    const { name, value } = event.target;
    setDateRange((current) => {
      if (name === "desde") return { desde: value, hasta: current.hasta < value ? value : current.hasta };
      return { desde: current.desde > value ? value : current.desde, hasta: value };
    });
  }

  function markGenerated(event: FormEvent<HTMLFormElement>) {
    const marker = event.currentTarget.elements.namedItem("generadoEn");
    if (marker instanceof HTMLInputElement) marker.value = String(Date.now());
  }

  return (
    <form className="grid grid-cols-1 items-end gap-3 rounded-[14px] border border-line bg-ivory p-3 shadow-[0_1px_2px_rgba(43,31,22,.04),0_6px_20px_rgba(43,31,22,.05)] sm:grid-cols-2 sm:p-4 lg:grid-cols-5 print:hidden" method="get" action="/reportes" onSubmit={markGenerated}>
      <input type="hidden" name="generado" value="1" />
      <input type="hidden" name="generadoEn" value="" />
      <label className="grid min-w-0 gap-1.5 text-xs font-semibold text-ink">Asunto<select className="h-10 min-w-0 rounded-lg border border-line bg-white px-3 text-sm font-normal text-ink outline-none transition focus:border-sage focus:ring-2 focus:ring-sage/15" name="asunto" defaultValue={subject}><option value="ventas">Ventas</option><option value="cotizaciones">Cotizaciones</option><option value="pedidos">Pedidos</option><option value="caja">Ingresos y egresos</option></select></label>
      <label className="grid min-w-0 gap-1.5 text-xs font-semibold text-ink">Período<select className="h-10 min-w-0 rounded-lg border border-line bg-white px-3 text-sm font-normal text-ink outline-none transition focus:border-sage focus:ring-2 focus:ring-sage/15" name="periodo" value={selectedPeriod} onChange={handlePeriodChange}><option value="hoy">Hoy</option><option value="7dias">Últimos 7 días</option><option value="30dias">Últimos 30 días</option><option value="manual">Manual</option></select></label>
      {isManual ? <>
        <label className="grid min-w-0 gap-1.5 text-xs font-semibold text-ink">Desde<input className="h-10 min-w-0 rounded-lg border border-line bg-white px-3 text-sm font-normal text-ink outline-none transition focus:border-sage focus:ring-2 focus:ring-sage/15" type="date" name="desde" value={dateRange.desde} max={dateRange.hasta} required onChange={handleDateChange} /></label>
        <label className="grid min-w-0 gap-1.5 text-xs font-semibold text-ink">Hasta<input className="h-10 min-w-0 rounded-lg border border-line bg-white px-3 text-sm font-normal text-ink outline-none transition focus:border-sage focus:ring-2 focus:ring-sage/15" type="date" name="hasta" value={dateRange.hasta} min={dateRange.desde} required onChange={handleDateChange} /></label>
      </> : <>
        <input type="hidden" name="desde" value={dateRange.desde} />
        <input type="hidden" name="hasta" value={dateRange.hasta} />
        <label className="grid min-w-0 gap-1.5 text-xs font-semibold text-ink">Desde<input className="h-10 min-w-0 cursor-not-allowed rounded-lg border border-line bg-[#f5f6f4] px-3 text-sm font-normal text-muted" type="date" value={dateRange.desde} disabled readOnly /></label>
        <label className="grid min-w-0 gap-1.5 text-xs font-semibold text-ink">Hasta<input className="h-10 min-w-0 cursor-not-allowed rounded-lg border border-line bg-[#f5f6f4] px-3 text-sm font-normal text-muted" type="date" value={dateRange.hasta} disabled readOnly /></label>
      </>}
      <button className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-sage px-4 text-sm font-semibold text-white transition hover:bg-walnut focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2" type="submit"><FileSearch className="size-4" aria-hidden="true" />Generar reporte</button>
    </form>
  );
}
