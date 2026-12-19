"use client";

function csvCell(value: string | number) {
  return `"${String(value).replaceAll('"', '""')}"`;
}

function downloadCsv(filename: string, rows: (string | number)[][]) {
  const csv = `\uFEFF${rows.map((row) => row.map(csvCell).join(",")).join("\r\n")}`;
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function ReportExportActions({ filename, rows }: { filename: string; rows: (string | number)[][] }) {
  return <div className="flex flex-wrap gap-2 print:hidden">
    <button className="min-h-10 rounded-lg bg-sage px-4 text-sm font-semibold text-white transition hover:bg-walnut focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2" type="button" onClick={() => window.print()}>Guardar como PDF</button>
    <button className="min-h-10 rounded-lg border border-stone-300 bg-white px-4 text-sm font-semibold text-sage transition hover:bg-sage/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2" type="button" onClick={() => downloadCsv(filename, rows)}>Descargar CSV</button>
  </div>;
}
