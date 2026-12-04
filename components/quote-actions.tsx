"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { acceptCotizacionAction, convertCotizacionAction } from "@/app/cotizaciones/actions";
import { useToast } from "@/components/toast-provider";

export function QuotePrintButton() {
  return <button className="inline-flex min-h-10 items-center justify-center rounded-lg border border-stone-300 bg-white px-4 text-sm font-semibold text-sage transition hover:bg-sage/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage" type="button" onClick={() => window.print()}>Imprimir / Guardar como PDF</button>;
}

export function QuoteActions({ id, tipo, estado, destinoId }: { id: string; tipo: "TIENDA" | "PEDIDO"; estado: string; destinoId: string | null }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [receiptType, setReceiptType] = useState("NOTA_VENTA");
  const pushToast = useToast();
  function accept() {
    startTransition(async () => { const result = await acceptCotizacionAction(id); pushToast(result.ok ? "success" : "error", result.message); if (result.ok) router.refresh(); });
  }
  function convert() {
    startTransition(async () => { const result = await convertCotizacionAction(id, receiptType); pushToast(result.ok ? "success" : "error", result.message); if (result.ok) router.refresh(); });
  }
  return <section className="grid gap-4 rounded-xl border border-stone-200 bg-ivory p-5 shadow-sm sm:p-6">
    <h2 className="m-0 text-base font-semibold text-ink">Respuesta del cliente</h2>
    {estado === "ELABORADA" && <button className="min-h-10 w-fit rounded-lg bg-sage px-4 text-sm font-semibold text-white transition hover:bg-walnut disabled:opacity-60" type="button" onClick={accept} disabled={pending}>{pending ? "Actualizando…" : "Marcar como aceptada"}</button>}
    {estado === "ACEPTADA" && tipo === "PEDIDO" && <div className="grid max-w-lg gap-3"><p className="m-0 text-sm text-muted">Convierte la cotización aceptada en un pedido usando los datos acordados.</p><button className="min-h-10 w-fit rounded-lg bg-sage px-4 text-sm font-semibold text-white transition hover:bg-walnut disabled:opacity-60" type="button" onClick={convert} disabled={pending}>{pending ? "Creando pedido…" : "Convertir en pedido"}</button></div>}
    {estado === "ACEPTADA" && tipo === "TIENDA" && <div className="grid max-w-lg gap-3"><p className="m-0 text-sm text-muted">Se volverá a comprobar el stock antes de registrar la venta.</p><label className="grid gap-1.5 text-xs font-semibold text-stone-600" htmlFor="quote-receipt">Comprobante de venta<select className="h-10 rounded-lg border border-stone-300 bg-white px-3 text-sm font-normal text-ink outline-none focus:border-sage focus:ring-2 focus:ring-sage/20" id="quote-receipt" value={receiptType} onChange={(event) => setReceiptType(event.target.value)}><option value="NOTA_VENTA">Nota de venta</option><option value="BOLETA">Boleta</option><option value="FACTURA">Factura</option></select></label><button className="min-h-10 w-fit rounded-lg bg-sage px-4 text-sm font-semibold text-white transition hover:bg-walnut disabled:opacity-60" type="button" onClick={convert} disabled={pending}>{pending ? "Registrando venta…" : "Convertir en venta"}</button></div>}
    {estado === "CONVERTIDA" && destinoId && <Link className="w-fit rounded-lg bg-sage/10 px-4 py-2.5 text-sm font-semibold text-sage hover:bg-sage/15" href={tipo === "PEDIDO" ? `/pedidos/${destinoId}` : `/ventas/${destinoId}`}>Abrir {tipo === "PEDIDO" ? "pedido" : "venta"} generado</Link>}
  </section>;
}
