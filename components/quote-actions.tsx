"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { acceptCotizacionAction, convertCotizacionAction } from "@/app/cotizaciones/actions";
import { useToast } from "@/components/toast-provider";
import { Select } from "@/components/ui/select";

const buttonClass = "inline-flex min-h-10 min-w-36 items-center justify-center gap-1.5 rounded-md bg-sage px-4 text-[13px] font-semibold text-white shadow-sm transition-colors hover:bg-sage-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60";

export function QuotePrintButton() {
  return <button className="inline-flex min-h-10 items-center justify-center rounded-lg border border-[#d5dae0] bg-white px-4 text-[13px] font-semibold text-sage transition-colors hover:bg-[#f3f4f6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage" type="button" onClick={() => window.print()}>Imprimir / Guardar como PDF</button>;
}

export function QuoteActions({ id, tipo, estado, onPedidoCreated }: { id: string; tipo: "TIENDA" | "PEDIDO"; estado: string; destinoId: string | null; onPedidoCreated?: (pedidoId: string) => Promise<void> | void }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [receiptType, setReceiptType] = useState("NOTA_VENTA");
  const pushToast = useToast();
  function accept() {
    startTransition(async () => { const result = await acceptCotizacionAction(id); pushToast(result.ok ? "success" : "error", result.message); if (result.ok) router.refresh(); });
  }
  function convert() {
    startTransition(async () => {
      const result = await convertCotizacionAction(id, receiptType);
      pushToast(result.ok ? "success" : "error", result.message);
      if (result.ok && result.destino === "pedido" && result.destinoId && onPedidoCreated) await onPedidoCreated(result.destinoId);
      else if (result.ok) router.refresh();
    });
  }
  return <section className="quote-actions flex flex-wrap items-end justify-between gap-3 rounded-lg border border-line bg-white px-4 py-3">
    <div className="grid gap-1">
      <h2 className="m-0 text-[13px] font-semibold text-ink">Respuesta del cliente</h2>
      <p className="m-0 text-xs text-muted">
        {estado === "ELABORADA" && "Pendiente de respuesta del cliente."}
        {estado === "ACEPTADA" && tipo === "PEDIDO" && "Convierte la cotización aceptada en un pedido con los datos acordados."}
        {estado === "ACEPTADA" && tipo === "TIENDA" && "Se volverá a comprobar el stock antes de registrar la venta."}
        {estado === "CONVERTIDA" && "Cotización convertida correctamente."}
      </p>
    </div>
    {estado === "ELABORADA" && <button className={buttonClass} type="button" onClick={accept} disabled={pending}>{pending ? "Actualizando…" : "Marcar como aceptada"}</button>}
    {estado === "ACEPTADA" && tipo === "PEDIDO" && <button className={buttonClass} type="button" onClick={convert} disabled={pending}>{pending ? "Creando pedido…" : "Convertir en pedido"}</button>}
    {estado === "ACEPTADA" && tipo === "TIENDA" && <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-end">
      <label className="grid gap-1.5 text-[13px] font-semibold text-ink/80" htmlFor="quote-receipt">Comprobante de venta<Select id="quote-receipt" value={receiptType} onChange={(event) => setReceiptType(event.target.value)}><option value="NOTA_VENTA">Nota de venta</option><option value="BOLETA">Boleta</option><option value="FACTURA">Factura</option></Select></label>
      <button className={buttonClass} type="button" onClick={convert} disabled={pending}>{pending ? "Registrando venta…" : "Convertir en venta"}</button>
    </div>}
  </section>;
}
