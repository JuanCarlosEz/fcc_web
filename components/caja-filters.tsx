"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CircleDot, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

type Filters = { buscar: string; periodo: string; dia: string; desde: string; hasta: string };
const icon = "pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8b9298]";
const pad = { paddingLeft: "2.25rem" };

export function CajaFilters({ filters }: { filters: Filters }) {
  const router = useRouter();
  const [form, setForm] = useState(filters);
  const change = (next: Partial<Filters>) => setForm((current) => ({ ...current, ...next }));

  useEffect(() => {
    if ([form.dia, form.desde, form.hasta].some((date) => !/^20\d{2}-/.test(date))) return;
    const url = `/caja?${new URLSearchParams(form)}`;
    if (url === `/caja?${new URLSearchParams(filters)}`) return;
    const timer = window.setTimeout(() => router.replace(url, { scroll: false }), 400);
    return () => window.clearTimeout(timer);
  }, [form, filters, router]);

  return (
    <div className="flex flex-col gap-2 lg:flex-row" role="search" aria-label="Filtrar caja">
      <div className="relative min-w-0 flex-1">
        <Search className={icon} strokeWidth={1.75} aria-hidden="true" />
        <Input aria-label="Buscar movimiento" style={pad} type="search" placeholder="Buscar por referencia, detalle o movimiento…" value={form.buscar} onChange={(event) => change({ buscar: event.target.value })} />
      </div>
      <div className="relative lg:w-48">
        <CircleDot className={icon} strokeWidth={1.75} aria-hidden="true" />
        <Select aria-label="Período" style={pad} value={form.periodo} onChange={(event) => change({ periodo: event.target.value })}>
          <option value="dia">Diario</option>
          <option value="semana">Semanal</option>
          <option value="mes">Mensual</option>
          <option value="rango">Rango de fechas</option>
        </Select>
      </div>
      {form.periodo === "rango" ? (
        <>
          <div className="lg:w-44"><Input aria-label="Desde" title="Desde" type="date" value={form.desde} onChange={(event) => change({ desde: event.target.value })} /></div>
          <div className="lg:w-44"><Input aria-label="Hasta" title="Hasta" type="date" value={form.hasta} onChange={(event) => change({ hasta: event.target.value })} /></div>
        </>
      ) : (
        <div className="lg:w-44"><Input aria-label="Fecha" title="Fecha" type="date" value={form.dia} onChange={(event) => change({ dia: event.target.value })} /></div>
      )}
    </div>
  );
}