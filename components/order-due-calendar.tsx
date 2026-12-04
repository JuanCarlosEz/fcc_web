"use client";

import { useMemo, useState } from "react";
import { ActionDialog } from "@/components/action-dialog";

type OrderDue = {
  id: string;
  codigo: string;
  tipoMueble: string;
  estado: string;
  fechaEntrega: string;
  cliente: { nombreRazonSocial: string };
};

const weekdays = ["L", "M", "X", "J", "V", "S", "D"];
const statusLabels: Record<string, string> = {
  PENDIENTE: "Pendiente",
  EN_ELABORACION: "En elaboración",
  LISTO_PARA_ENTREGA: "Listo para entrega",
};

export function OrderDueCalendar({ orders, today }: { orders: OrderDue[]; today: string }) {
  const [month, setMonth] = useState(() => today.slice(0, 7));
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [year, monthIndex] = month.split("-").map(Number);
  const monthDate = new Date(Date.UTC(year, monthIndex - 1, 1, 12));
  const daysInMonth = new Date(Date.UTC(year, monthIndex, 0)).getUTCDate();
  const firstWeekday = (monthDate.getUTCDay() + 6) % 7;
  const monthTitle = new Intl.DateTimeFormat("es-PE", { month: "long", year: "numeric", timeZone: "UTC" }).format(monthDate);
  const ordersByDate = useMemo(() => {
    const grouped = new Map<string, OrderDue[]>();
    for (const order of orders) {
      const current = grouped.get(order.fechaEntrega) ?? [];
      current.push(order);
      grouped.set(order.fechaEntrega, current);
    }
    return grouped;
  }, [orders]);
  const days = [...Array.from({ length: firstWeekday }, () => null), ...Array.from({ length: daysInMonth }, (_, index) => index + 1)];
  const selectedOrders = selectedDate ? ordersByDate.get(selectedDate) ?? [] : [];

  function changeMonth(delta: number) {
    const next = new Date(Date.UTC(year, monthIndex - 1 + delta, 1, 12));
    setMonth(`${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, "0")}`);
    setSelectedDate(null);
  }

  return <ActionDialog
    trigger={<><svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/><path d="m9 16 2 2 4-4"/></svg><span className="hidden sm:inline">Calendario</span></>}
    triggerClass="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-stone-300 bg-white px-3 text-sm font-semibold text-stone-700 shadow-sm transition hover:border-sage/50 hover:bg-sage/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2"
    eyebrow="Entregas pendientes"
    title="Calendario de pedidos"
    description="Consulta por mes las fechas acordadas de entrega. Los días rojos tienen uno o más pedidos pendientes."
    size="wide"
  >
    {() => <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(250px,.85fr)]">
      <section className="min-w-0 rounded-xl border border-stone-200 bg-white p-4 sm:p-5" aria-label={`Calendario de ${monthTitle}`}>
        <header className="mb-4 flex items-center justify-between gap-3">
          <button className="grid size-10 place-items-center rounded-lg border border-stone-200 text-lg text-stone-700 transition hover:bg-stone-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage" type="button" onClick={() => changeMonth(-1)} aria-label="Mes anterior">‹</button>
          <h3 className="m-0 text-base font-semibold capitalize text-ink">{monthTitle}</h3>
          <button className="grid size-10 place-items-center rounded-lg border border-stone-200 text-lg text-stone-700 transition hover:bg-stone-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage" type="button" onClick={() => changeMonth(1)} aria-label="Mes siguiente">›</button>
        </header>
        <div className="grid grid-cols-7 gap-1 text-center">{weekdays.map((day, index) => <span className="py-2 text-xs font-bold text-muted" key={`${day}-${index}`}>{day}</span>)}
          {days.map((day, index) => {
            if (!day) return <span key={`empty-${index}`} aria-hidden="true" />;
            const date = `${month}-${String(day).padStart(2, "0")}`;
            const hasOrders = (ordersByDate.get(date)?.length ?? 0) > 0;
            const isSelected = selectedDate === date;
            const isToday = today === date;
            return <button className={`relative grid aspect-square min-h-10 place-items-center rounded-lg text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage ${isSelected ? "bg-red-700 text-white" : hasOrders ? "bg-red-50 font-bold text-red-700 hover:bg-red-100" : "text-stone-700 hover:bg-stone-100"} ${isToday && !isSelected ? "ring-1 ring-inset ring-sage" : ""}`} type="button" key={date} onClick={() => setSelectedDate(date)} aria-pressed={isSelected} aria-label={`${day} de ${monthTitle}${hasOrders ? `, ${ordersByDate.get(date)?.length} pedidos por entregar` : ""}`}>
              {day}{hasOrders && <span className={`absolute bottom-1 size-1.5 rounded-full ${isSelected ? "bg-white" : "bg-red-600"}`} aria-hidden="true" />}
            </button>;
          })}
        </div>
        <p className="mb-0 mt-4 flex items-center gap-2 text-xs text-muted"><span className="size-2 rounded-full bg-red-600" aria-hidden="true" /> Fecha con pedidos pendientes de entrega</p>
      </section>
      <section className="min-w-0 rounded-xl border border-stone-200 bg-white p-4 sm:p-5" aria-live="polite">
        <h3 className="m-0 text-base font-semibold text-ink">{selectedDate ? new Intl.DateTimeFormat("es-PE", { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${selectedDate}T12:00:00Z`)) : "Pedidos del día"}</h3>
        {!selectedDate ? <p className="mb-0 mt-3 text-sm leading-6 text-muted">Selecciona una fecha del calendario para consultar sus entregas.</p> : selectedOrders.length ? <ul className="mt-4 grid max-h-80 list-none gap-3 overflow-y-auto p-0">{selectedOrders.map((order) => <li className="rounded-lg border border-red-100 bg-red-50/60 p-3" key={order.id}><p className="m-0 text-xs font-bold text-red-700">{order.codigo}</p><p className="mb-0 mt-1 break-words text-sm font-semibold text-ink">{order.tipoMueble}</p><p className="mb-0 mt-1 break-words text-xs text-stone-600">Cliente: {order.cliente.nombreRazonSocial}</p><span className="mt-2 inline-flex rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-stone-700">{statusLabels[order.estado] ?? order.estado}</span></li>)}</ul> : <p className="mb-0 mt-3 rounded-lg bg-stone-50 p-4 text-sm text-muted">No hay pedidos pendientes con entrega acordada para este día.</p>}
      </section>
    </div>}
  </ActionDialog>;
}
