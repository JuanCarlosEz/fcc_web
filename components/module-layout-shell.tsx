"use client";

import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { ChevronRight, ChevronsLeft, ChevronsRight, Menu, X } from "lucide-react";
import { StockAlertBell, type StockAlertItem } from "@/components/stock-alert-bell";

export function ModuleLayoutShell({ sidebar, title, role, profileName, initials, content, stockAlerts, stockAlertCount }: { sidebar: ReactNode; title: string; role: string; profileName: string; initials: string; content: ReactNode; stockAlerts: StockAlertItem[]; stockAlertCount: number }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (sessionStorage.getItem("muebleria:sidebar-collapsed") === "true") setCollapsed(true);
  }, []);

  function toggleCollapsed() {
    setCollapsed((value) => {
      const next = !value;
      if (next) sessionStorage.setItem("muebleria:sidebar-collapsed", "true");
      else sessionStorage.removeItem("muebleria:sidebar-collapsed");
      return next;
    });
  }

  return (
    <div className="flex min-h-screen gap-3 bg-fresno p-2 text-ink antialiased md:p-3 print:block print:p-0">
      {/* Escritorio: tarjeta flotante, expandida o contraída */}
      <div
        data-collapsed={collapsed}
        className={`group/side sticky top-3 z-30 h-[calc(100dvh-1.5rem)] shrink-0 self-start transition-[width] duration-200 max-md:hidden print:hidden ${collapsed ? "w-[76px]" : "w-64"}`}
      >
        {sidebar}
        <button
          className={`absolute grid size-8 place-items-center rounded-lg text-muted transition-colors hover:bg-fresno hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage ${collapsed ? "left-1/2 top-16 -translate-x-1/2" : "right-4 top-[26px]"}`}
          type="button"
          aria-label={collapsed ? "Expandir menú" : "Contraer menú"}
          title={collapsed ? "Expandir menú" : "Contraer menú"}
          aria-expanded={!collapsed}
          onClick={toggleCollapsed}
        >
          {collapsed ? <ChevronsRight className="size-[18px]" strokeWidth={1.75} aria-hidden="true" /> : <ChevronsLeft className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />}
        </button>
      </div>

      {/* Móvil: panel lateral */}
      {mobileOpen && (
        <>
          <button className="fixed inset-0 z-40 border-0 bg-black/40 backdrop-blur-sm md:hidden print:hidden" type="button" aria-label="Cerrar menú" onClick={() => setMobileOpen(false)} />
          <div
            data-collapsed="false"
            className="group/side fixed inset-y-0 left-0 z-50 w-[min(300px,88vw)] p-2 md:hidden print:hidden"
            onClick={(event) => {
              const target = event.target;
              if (target instanceof Element && target.closest("a")) setMobileOpen(false);
            }}
          >
            {sidebar}
            <button
              className="absolute right-6 top-[26px] grid size-8 place-items-center rounded-lg text-muted transition-colors hover:bg-fresno hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage"
              type="button"
              aria-label="Cerrar menú"
              onClick={() => setMobileOpen(false)}
            >
              <X className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        </>
      )}

      <main className="min-w-0 flex-1">
        <header className="sticky top-2 z-20 flex h-16 items-center gap-3 rounded-2xl border border-line/70 bg-ivory/90 px-4 shadow-card backdrop-blur-md sm:px-5 md:top-3 print:hidden">
          <button
            className="grid size-9 shrink-0 place-items-center rounded-lg border border-line bg-ivory text-ink/70 transition-colors hover:bg-fresno hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage md:hidden"
            type="button"
            aria-label="Abrir menú"
            onClick={() => setMobileOpen(true)}
          >
            <Menu className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
          </button>
          <nav className="flex min-w-0 flex-1 items-center gap-1.5 text-sm" aria-label="Ubicación">
            <span className="hidden text-muted sm:inline">Mueblería</span>
            <ChevronRight className="hidden size-3.5 text-muted/60 sm:block" strokeWidth={2} aria-hidden="true" />
            <span className="truncate font-semibold text-ink">{title}</span>
          </nav>
          <div className="flex shrink-0 items-center gap-3">
            <StockAlertBell alerts={stockAlerts} count={stockAlertCount} />
            <span className="hidden h-6 w-px bg-line sm:block" aria-hidden="true" />
            <div className="flex items-center gap-2.5" aria-label={`Perfil de ${profileName}, ${role}`}>
              <span className="grid size-9 place-items-center rounded-full bg-sage text-xs font-semibold text-white" aria-hidden="true">{initials}</span>
              <div className="hidden min-w-0 leading-tight md:grid">
                <strong className="max-w-[160px] truncate text-[13px] font-semibold text-ink">{profileName}</strong>
                <span className="text-xs text-muted">{role}</span>
              </div>
            </div>
          </div>
        </header>
        {content}
      </main>
    </div>
  );
}