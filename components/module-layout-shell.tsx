"use client";

import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { StockAlertBell, type StockAlertItem } from "@/components/stock-alert-bell";

export function ModuleLayoutShell({ sidebar, title, role, profileName, initials, content, stockAlerts, stockAlertCount }: { sidebar: ReactNode; title: string; role: string; profileName: string; initials: string; content: ReactNode; stockAlerts: StockAlertItem[]; stockAlertCount: number }) {
  const [sidebarVisible, setSidebarVisible] = useState(true);

  useEffect(() => {
    const savedPreference = sessionStorage.getItem("muebleria:sidebar-hidden");
    if (savedPreference !== null) {
      setSidebarVisible(savedPreference !== "true");
    } else if (window.matchMedia("(max-width: 760px)").matches) {
      sessionStorage.setItem("muebleria:sidebar-hidden", "true");
      setSidebarVisible(false);
    }
  }, []);

  function hideSidebar() {
    sessionStorage.setItem("muebleria:sidebar-hidden", "true");
    setSidebarVisible(false);
  }

  function showSidebar() {
    sessionStorage.removeItem("muebleria:sidebar-hidden");
    setSidebarVisible(true);
  }

  return (
    <div className={`module-layout flex min-h-screen bg-fresno text-ink ${sidebarVisible ? "" : "module-sidebar-hidden"}`}>
      {sidebarVisible && <div className="module-sidebar-region sticky top-0 z-30 h-screen w-60 shrink-0 self-start max-md:fixed max-md:left-0 max-md:top-0 max-md:h-dvh max-md:w-[min(292px,86vw)] max-md:shadow-2xl" onClick={(event) => {
        const target = event.target;
        if (target instanceof Element && target.closest("a.module-nav-link") && window.matchMedia("(max-width: 760px)").matches) hideSidebar();
      }}>
        {sidebar}
        <button className="module-sidebar-toggle module-sidebar-toggle-in-menu absolute right-3 top-5 grid size-9 place-items-center rounded-lg border border-white/20 bg-white/10 text-white transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-oak" type="button" aria-label="Ocultar menú de módulos" title="Ocultar menú" aria-expanded="true" onClick={hideSidebar}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M9 4v16M15 9l-3 3 3 3" /></svg>
        </button>
      </div>}
      {sidebarVisible && <button className="module-sidebar-scrim fixed inset-0 z-[29] hidden border-0 bg-black/40 backdrop-blur-sm max-md:block" type="button" aria-label="Cerrar menú de módulos" onClick={hideSidebar} />}
      <main className="module-main min-w-0 flex-1">
        <header className="module-topbar sticky top-0 z-20 flex h-16 items-center justify-between border-b border-stone-200 bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-10">
          {!sidebarVisible && <button className="module-sidebar-toggle module-sidebar-toggle-restore mr-3 grid size-9 shrink-0 place-items-center rounded-lg border border-stone-200 bg-white text-sage transition hover:bg-stone-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage" type="button" aria-label="Mostrar menú de módulos" title="Mostrar menú" aria-expanded="false" onClick={showSidebar}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M9 4v16M15 9l3 3-3 3" /></svg>
          </button>}
          <span className="min-w-0 flex-1 truncate text-sm font-semibold tracking-tight text-ink sm:text-base">{title}</span>
          <div className="module-topbar-actions flex shrink-0 items-center gap-3"><StockAlertBell alerts={stockAlerts} count={stockAlertCount} /><div className="module-profile flex items-center" aria-label={`Perfil de ${profileName}, ${role}`}><span className="module-avatar grid size-9 place-items-center rounded-full border border-oak/60 bg-oak/30 text-xs font-bold text-walnut" aria-hidden="true">{initials}</span></div></div>
        </header>
        {content}
      </main>
    </div>
  );
}
