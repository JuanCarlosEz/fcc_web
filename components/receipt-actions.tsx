"use client";

import { buildReceiptHtml, type ReceiptData } from "@/lib/sales-receipt";

export function ReceiptActions({ sale }: { sale: ReceiptData }) {
  function download() {
    const blob = new Blob([buildReceiptHtml(sale)], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${sale.codigo}.html`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mb-4 flex flex-wrap justify-end gap-2 print:hidden">
      <button className="min-h-10 rounded-lg bg-sage px-4 text-sm font-semibold text-white transition hover:bg-walnut" type="button" onClick={() => window.print()}>Imprimir / Guardar como PDF</button>
      <button className="min-h-10 rounded-lg border border-stone-300 bg-white px-4 text-sm font-semibold text-sage transition hover:bg-sage/5" type="button" onClick={download}>Descargar comprobante</button>
    </div>
  );
}
