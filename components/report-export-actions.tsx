"use client";

export function ReportExportActions() {
  function printReport() {
    const cleanup = () => document.body.classList.remove("printing-report");
    document.body.classList.add("printing-report");
    window.addEventListener("afterprint", cleanup, { once: true });
    window.print();
  }

  return <div className="report-export-actions flex flex-wrap gap-2 print:hidden">
    <button className="min-h-10 rounded-lg bg-sage px-4 text-sm font-semibold text-white transition hover:bg-walnut focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2" type="button" onClick={printReport}>Guardar como PDF</button>
  </div>;
}
