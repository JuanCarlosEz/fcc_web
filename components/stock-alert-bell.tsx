"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Bell } from "lucide-react";

export type StockAlertItem = { id: string; nombre: string; stock: number; stockMinimo: number };

export function StockAlertBell({ alerts, count }: { alerts: StockAlertItem[]; count: number }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div className="relative" ref={rootRef}>
      <button
        className="relative grid size-10 place-items-center rounded-[10px] border border-line bg-ivory text-ink/70 transition-colors hover:bg-fresno hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage"
        type="button"
        aria-label={count ? `${count} alertas de stock` : "Alertas de stock: ninguna"}
        aria-expanded={open}
        aria-controls="stock-alert-popover"
        onClick={() => setOpen((value) => !value)}
      >
        <Bell className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
        {count > 0 && (
          <span className="absolute -right-1.5 -top-1.5 grid min-w-5 place-items-center rounded-full border-2 border-ivory bg-mahogany px-1 text-[10px] font-semibold leading-4 text-white">
            {count > 99 ? "99+" : count}
          </span>
        )}
      </button>

      {open && (
        <div
          className="absolute right-0 top-[calc(100%+10px)] z-50 w-[min(340px,calc(100vw-2rem))] rounded-card border border-line bg-ivory p-4 shadow-[0_18px_50px_rgba(43,31,22,.18)]"
          id="stock-alert-popover"
          role="region"
          aria-label="Alertas de stock mínimo"
        >
          <header className="flex items-center justify-between gap-3 border-b border-line pb-3">
            <strong className="text-sm font-semibold text-ink">Alertas de stock</strong>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${count > 0 ? "bg-mahogany/10 text-mahogany" : "bg-olive/10 text-olive"}`}>{count}</span>
          </header>

          {count === 0 ? (
            <p className="my-4 text-sm text-muted">No hay productos bajo el stock mínimo.</p>
          ) : (
            <>
              <ul className="my-2 grid max-h-60 list-none gap-0 overflow-auto p-0">
                {alerts.map((item) => (
                  <li className="flex items-center justify-between gap-3 border-b border-line/70 py-2.5 last:border-0" key={item.id}>
                    <strong className="min-w-0 truncate text-[13px] font-medium text-ink">{item.nombre}</strong>
                    <span className="shrink-0 text-right text-xs text-muted">
                      <b className="font-semibold text-mahogany">{item.stock}</b> · mín. {item.stockMinimo}
                    </span>
                  </li>
                ))}
              </ul>
              <Link
                className="flex items-center justify-between border-t border-line pt-3 text-[13px] font-semibold text-sage no-underline hover:text-sage-dark"
                href="/inventario#existencias"
                onClick={() => setOpen(false)}
              >
                Ver inventario{count > alerts.length ? ` (${count})` : ""}
                <ArrowRight className="size-4" strokeWidth={1.75} aria-hidden="true" />
              </Link>
            </>
          )}
        </div>
      )}
    </div>
  );
}