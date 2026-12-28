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
    <div className="mb-3 flex flex-wrap justify-end gap-2 print:hidden">
      <button className="inline-flex min-h-10 items-center justify-center rounded-md bg-sage px-4 text-[13px] font-semibold text-white shadow-sm transition-colors hover:bg-sage-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage" type="button" onClick={() => window.print()}>Imprimir / Guardar como PDF</button>
      <button className="inline-flex min-h-10 items-center justify-center rounded-lg border border-[#d5dae0] bg-white px-4 text-[13px] font-semibold text-sage transition-colors hover:bg-[#f3f4f6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage" type="button" onClick={download}>Descargar comprobante</button>
    </div>
  );
}
