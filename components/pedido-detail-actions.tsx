"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { advancePedidoStatusAction, deliverPedidoAction } from "@/app/pedidos/actions";
import { useToast } from "@/components/toast-provider";
import { Select } from "@/components/ui/select";
import { SaleViewDialog } from "@/components/sale-view-dialog";

type Supplier = { id: string; nombreRazonSocial: string };

export function PedidoDetailActions({ pedidoId, estado, ventaId, proveedorId, proveedores }: { pedidoId: string; estado: string; ventaId: string | null; proveedorId: string | null; proveedores: Supplier[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [receiptType, setReceiptType] = useState("NOTA_VENTA");
  const pushToast = useToast();
  const [finalSaleId, setFinalSaleId] = useState(ventaId);
  const [showFinalReceipt, setShowFinalReceipt] = useState(false);
  const [selectedSupplierId, setSelectedSupplierId] = useState(proveedorId ?? "");

  function advance() {
    startTransition(async () => {
      const result = await advancePedidoStatusAction(pedidoId, estado === "PENDIENTE" ? selectedSupplierId : undefined);
      pushToast(result.ok ? "success" : "error", result.message);
      if (result.ok) router.refresh();
    });
  }

  function deliver() {
    startTransition(async () => {
      const result = await deliverPedidoAction(pedidoId, receiptType);
      pushToast(result.ok ? "success" : "error", result.message);
      if (result.ventaId) setFinalSaleId(result.ventaId);
      if (result.ok) router.refresh();
    });
  }

  const btn = "inline-flex h-10 w-full max-w-72 items-center justify-center rounded-md bg-sage px-4 text-[13px] font-semibold text-white shadow-sm transition-colors hover:bg-sage-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60";
  const label = "text-[13px] font-semibold text-ink/80";

  return (
    <section className="grid content-start gap-2.5 rounded-2xl bg-white p-4">
      <h2 className="m-0 text-[13px] font-semibold text-ink">Seguimiento y entrega</h2>
      {estado === "PENDIENTE" && (
        <div className="grid gap-2.5">
          <p className="m-0 text-xs text-muted">Designa al proveedor que fabricará el mueble antes de iniciar la elaboración.</p>
          {proveedores.length ? (
            <div className="grid gap-1.5">
              <label className={label} htmlFor="pedido-proveedor">Proveedor</label>
              <Select id="pedido-proveedor" value={selectedSupplierId} onChange={(event) => setSelectedSupplierId(event.target.value)} required>
                <option value="" disabled>Selecciona un proveedor</option>
                {proveedores.map((supplier) => <option key={supplier.id} value={supplier.id}>{supplier.nombreRazonSocial}</option>)}
              </Select>
            </div>
          ) : <p className="m-0 rounded-lg border border-mahogany/20 bg-mahogany/5 p-3 text-[13px] text-mahogany" role="status">No hay proveedores activos. Solicita al administrador que registre uno en el módulo Proveedores.</p>}
          <button className={btn} type="button" onClick={advance} disabled={pending || !selectedSupplierId || proveedores.length === 0}>{pending ? "Actualizando…" : "Iniciar elaboración"}</button>
        </div>
      )}
      {estado === "EN_ELABORACION" && <button className={btn} type="button" onClick={advance} disabled={pending}>{pending ? "Actualizando…" : "Marcar listo para entrega"}</button>}
      {estado === "LISTO_PARA_ENTREGA" && (
        <div className="grid gap-2.5">
          <p className="m-0 text-xs text-muted">Confirma la entrega para cancelar el saldo pendiente y generar el comprobante final.</p>
          <div className="grid gap-1.5">
            <label className={label} htmlFor="pedido-comprobante-final">Tipo de comprobante</label>
            <Select id="pedido-comprobante-final" value={receiptType} onChange={(event) => setReceiptType(event.target.value)}>
              <option value="NOTA_VENTA">Nota de venta</option><option value="BOLETA">Boleta</option><option value="FACTURA">Factura</option>
            </Select>
          </div>
          <button className={btn} type="button" onClick={deliver} disabled={pending}>{pending ? "Registrando entrega…" : "Registrar entrega y cancelar saldo"}</button>
        </div>
      )}
      {estado === "ENTREGADO" && finalSaleId && <>
        <button className="inline-flex min-h-9 w-fit items-center rounded-lg border border-line bg-white px-4 text-[13px] font-semibold text-sage transition-colors hover:bg-[#f3f4f6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage" type="button" onClick={() => setShowFinalReceipt(true)}>Ver comprobante final</button>
        <SaleViewDialog saleId={finalSaleId} codigo="Comprobante final" open={showFinalReceipt} onClose={() => setShowFinalReceipt(false)} />
      </>}
    </section>
  );
}
