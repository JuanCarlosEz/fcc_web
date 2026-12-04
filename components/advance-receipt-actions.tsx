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
  return <div className="mb-4 flex flex-wrap justify-end gap-2 print:hidden"><button className="min-h-10 rounded-lg bg-sage px-4 text-sm font-semibold text-white transition hover:bg-walnut" type="button" onClick={() => window.print()}>Imprimir / Guardar como PDF</button><button className="min-h-10 rounded-lg border border-stone-300 bg-white px-4 text-sm font-semibold text-sage transition hover:bg-sage/5" type="button" onClick={download}>Descargar recibo</button></div>;
}
