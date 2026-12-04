"use client";

import Link from "next/link";
import { useState } from "react";

export type StockAlertItem = { id: string; nombre: string; stock: number; stockMinimo: number };

export function StockAlertBell({ alerts, count }: { alerts: StockAlertItem[]; count: number }) {
  const [open, setOpen] = useState(false);
  return <div className="relative">
    <button className="relative grid size-10 place-items-center rounded-xl border border-stone-200 bg-white text-amber-700 transition hover:bg-amber-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage" type="button" aria-label={count ? `${count} alertas de stock` : "Alertas de stock: ninguna"} aria-expanded={open} aria-controls="stock-alert-popover" onClick={() => setOpen((value) => !value)}>
      <svg className="size-5 fill-amber-400 stroke-amber-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></svg>
      {count > 0 && <span className="absolute -right-1.5 -top-1.5 grid min-w-5 place-items-center rounded-full border-2 border-white bg-red-600 px-1 text-[10px] font-bold leading-4 text-white">{count > 99 ? "99+" : count}</span>}
    </button>
    {open && <div className="absolute right-0 top-[calc(100%+12px)] z-50 w-[min(330px,calc(100vw-2rem))] rounded-xl border border-stone-200 bg-white p-4 shadow-xl" id="stock-alert-popover" role="region" aria-label="Alertas de stock mínimo">
      <header className="flex items-center justify-between gap-3 border-b border-stone-100 pb-3 text-sm"><strong className="font-semibold text-ink">Alertas de stock</strong><span className="font-bold text-red-700">{count}</span></header>
      {count === 0 ? <p className="my-3 text-sm text-muted">No hay productos bajo el stock mínimo.</p> : <>
        <ul className="my-3 grid max-h-60 list-none gap-2 overflow-auto p-0">{alerts.map((item) => <li className="grid gap-0.5 text-sm" key={item.id}><strong className="font-medium text-ink">{item.nombre}</strong><span className="text-xs text-muted">{item.stock} disp. · mínimo {item.stockMinimo}</span></li>)}</ul>
        <Link className="block border-t border-stone-100 pt-3 text-sm font-semibold text-sage hover:underline" href="/inventario#existencias" onClick={() => setOpen(false)}>Ver inventario{count > alerts.length ? ` (${count})` : ""}</Link>
      </>}
    </div>}
  </div>;
}
