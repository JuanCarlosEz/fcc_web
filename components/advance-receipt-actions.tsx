"use client";

import { buildAdvanceReceiptHtml, type AdvanceReceiptData } from "@/lib/pedido-receipt";

export function AdvanceReceiptActions({ order }: { order: AdvanceReceiptData }) {
  function download() {
    const file = new Blob([buildAdvanceReceiptHtml(order)], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${order.codigo}-adelanto.html`;
    link.click();
    URL.revokeObjectURL(url);
  }
  return (
    <div className="mb-3 flex flex-wrap justify-end gap-2 print:hidden">
      <button className="inline-flex min-h-10 items-center justify-center rounded-md bg-sage px-4 text-[13px] font-semibold text-white shadow-sm transition-colors hover:bg-sage-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage" type="button" onClick={() => window.print()}>Imprimir / Guardar como PDF</button>
      <button className="inline-flex min-h-10 items-center justify-center rounded-lg border border-[#d5dae0] bg-white px-4 text-[13px] font-semibold text-sage transition-colors hover:bg-[#f3f4f6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage" type="button" onClick={download}>Descargar recibo</button>
    </div>
  );
}
