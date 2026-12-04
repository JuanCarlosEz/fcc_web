"use client";

type SaleReportRow = { fecha: string; codigo: string; cliente: string; comprobante: string; detalle: string; cantidad: number; total: string };
type CashReportRow = { fecha: string; tipo: string; referencia: string; detalle: string; ingreso: string; egreso: string };

function csvCell(value: string | number) {
  const text = String(value).replaceAll('"', '""');
  return `"${text}"`;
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

export function ReportExportActions({ sales, cash, period }: { sales: SaleReportRow[]; cash?: CashReportRow[]; period: string }) {
  return <div className="flex flex-wrap justify-end gap-2 print:hidden">
    <button className="min-h-10 rounded-lg border border-stone-300 bg-white px-4 text-sm font-semibold text-sage transition hover:bg-sage/5" type="button" onClick={() => window.print()}>Imprimir / Guardar como PDF</button>
    <button className="min-h-10 rounded-lg border border-stone-300 bg-white px-4 text-sm font-semibold text-sage transition hover:bg-sage/5" type="button" onClick={() => downloadCsv(`reporte-ventas-${period}.csv`, [["Fecha", "Código", "Cliente", "Comprobante", "Detalle", "Unidades", "Total vendido"], ...sales.map((row) => [row.fecha, row.codigo, row.cliente, row.comprobante, row.detalle, row.cantidad, row.total])])}>Descargar ventas CSV</button>
    {cash && <button className="min-h-10 rounded-lg border border-stone-300 bg-white px-4 text-sm font-semibold text-sage transition hover:bg-sage/5" type="button" onClick={() => downloadCsv(`reporte-caja-${period}.csv`, [["Fecha", "Movimiento", "Referencia", "Detalle", "Ingreso", "Egreso"], ...cash.map((row) => [row.fecha, row.tipo, row.referencia, row.detalle, row.ingreso, row.egreso])])}>Descargar caja CSV</button>}
  </div>;
}
