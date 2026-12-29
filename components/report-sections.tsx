"use client";

import { useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { FileText, History, ArrowUpRight } from "lucide-react";

const HISTORY_KEY = "muebleria-report-history-v1";
type Tab = "generated" | "history";
const HISTORY_UPDATED_EVENT = "muebleria-report-history-updated";

function subscribeToHistory(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(HISTORY_UPDATED_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(HISTORY_UPDATED_EVENT, onChange);
  };
}

function getHistorySnapshot() {
  return window.localStorage.getItem(HISTORY_KEY) ?? "[]";
}

function parseHistory(snapshot: string): ReportHistoryItem[] {
  try {
    const saved: unknown = JSON.parse(snapshot);
    if (!Array.isArray(saved)) return [];
    return saved.filter((item): item is ReportHistoryItem => Boolean(
      item && typeof item === "object" &&
      "key" in item && typeof item.key === "string" &&
      "href" in item && typeof item.href === "string" &&
      "subject" in item && typeof item.subject === "string" &&
      "period" in item && typeof item.period === "string" &&
      "dateRange" in item && typeof item.dateRange === "string" &&
      "generatedAt" in item && typeof item.generatedAt === "string",
    ));
  } catch {
    return [];
  }
}

export type ReportHistoryItem = {
  key: string;
  href: string;
  subject: string;
  period: string;
  dateRange: string;
  generatedAt: string;
};

export function ReportSections({
  generated,
  currentReport,
  children,
}: {
  generated: boolean;
  currentReport: ReportHistoryItem | null;
  children: ReactNode;
}) {
  const [activeTab, setActiveTab] = useState<Tab>("generated");
  const router = useRouter();
  const historySnapshot = useSyncExternalStore(subscribeToHistory, getHistorySnapshot, () => "[]");
  const history = useMemo(() => parseHistory(historySnapshot), [historySnapshot]);

  useEffect(() => {
    if (!generated || !currentReport) return;

    const current = parseHistory(window.localStorage.getItem(HISTORY_KEY) ?? "[]");
    if (current.some((item) => item.key === currentReport.key)) return;
    const reportToSave = { ...currentReport, generatedAt: currentReport.generatedAt || new Date().toISOString() };
    const next = [reportToSave, ...current].slice(0, 30);
    try {
      window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(HISTORY_UPDATED_EVENT));
    } catch {
      // The current report remains available even if browser storage is full.
    }
  }, [currentReport, generated]);

  function selectTab(tab: Tab) {
    setActiveTab(tab);
  }

  const showHistory = activeTab === "history";

  return (
    <section className="min-w-0" aria-label="Reportes generados e historial">
      <div className="relative mb-4 grid grid-cols-2 border-b border-line" role="tablist" aria-label="Secciones de reportes">
        <span className={`absolute bottom-0 left-0 h-0.5 w-1/2 bg-sage transition-transform duration-300 ease-out ${showHistory ? "translate-x-full" : "translate-x-0"}`} aria-hidden="true" />
        <button id="generated-report-tab" className={`inline-flex min-h-11 items-center justify-center gap-2 px-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sage ${showHistory ? "text-muted" : "text-sage"}`} type="button" role="tab" aria-controls="generated-report-panel" aria-selected={!showHistory} onClick={() => selectTab("generated")}><FileText className="size-4" aria-hidden="true" />Reporte generado</button>
        <button id="report-history-tab" className={`inline-flex min-h-11 items-center justify-center gap-2 px-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sage ${showHistory ? "text-sage" : "text-muted"}`} type="button" role="tab" aria-controls="report-history-panel" aria-selected={showHistory} onClick={() => selectTab("history")}><History className="size-4" aria-hidden="true" />Historial de reportes</button>
      </div>

      <div id="generated-report-panel" role="tabpanel" aria-labelledby="generated-report-tab" hidden={showHistory}>
        {generated ? children : <div className="grid min-h-48 place-items-center rounded-[14px] border border-dashed border-line bg-white px-5 py-10 text-center"><div><span className="mx-auto mb-3 grid size-11 place-items-center rounded-2xl bg-sage/10 text-sage" aria-hidden="true"><FileText className="size-5" /></span><h2 className="m-0 text-base font-semibold text-ink">Aún no hay un reporte generado</h2><p className="mb-0 mt-2 text-sm text-muted">Selecciona el asunto y el período, luego pulsa “Generar reporte”.</p></div></div>}
      </div>

      <div id="report-history-panel" role="tabpanel" aria-labelledby="report-history-tab" hidden={!showHistory}>
        {history.length ? <ul className="m-0 grid list-none gap-2 p-0">{history.map((item) => <li className="flex flex-col justify-between gap-3 rounded-xl border border-line bg-white p-4 transition-colors hover:bg-[#fbfcfb] sm:flex-row sm:items-center" key={item.key}><div className="flex min-w-0 items-start gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-xl bg-sage/10 text-sage"><FileText className="size-4" aria-hidden="true" /></span><div className="min-w-0"><p className="m-0 font-semibold text-ink">{item.subject}</p><p className="mb-0 mt-1 text-sm text-muted">{item.period} · {item.dateRange}</p><p className="mb-0 mt-1 text-xs text-muted">Generado {new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Lima" }).format(new Date(item.generatedAt))}</p></div></div><button className="inline-flex min-h-9 shrink-0 items-center justify-center gap-2 rounded-lg border border-line px-3 text-sm font-semibold text-sage transition hover:bg-sage/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage" type="button" onClick={() => router.push(item.href)}>Consultar reporte<ArrowUpRight className="size-4" aria-hidden="true" /></button></li>)}</ul> : <div className="grid min-h-48 place-items-center rounded-[14px] border border-dashed border-line bg-white px-5 py-10 text-center"><div><h2 className="m-0 text-base font-semibold text-ink">Todavía no hay reportes en el historial</h2><p className="mb-0 mt-2 text-sm text-muted">Los reportes que generes aparecerán aquí en este navegador.</p></div></div>}
      </div>
    </section>
  );
}
