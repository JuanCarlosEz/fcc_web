"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { advancePedidoStatusAction, deliverPedidoAction } from "@/app/pedidos/actions";
import { useToast } from "@/components/toast-provider";
import { Select } from "@/components/ui/select";


type Supplier = { id: string; nombreRazonSocial: string };

export function PedidoDetailActions({ pedidoId, estado, ventaId, proveedorId, proveedores }: { pedidoId: string; estado: string; ventaId: string | null; proveedorId: string | null; proveedores: Supplier[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [receiptType, setReceiptType] = useState("NOTA_VENTA");
  const pushToast = useToast();
  const [finalSaleId, setFinalSaleId] = useState(ventaId);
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

  const btn = "inline-flex h-10 w-full items-center justify-center rounded-lg border border-[#d5dae0] bg-white px-4 text-xs font-semibold text-sage transition hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";
  const label = "text-xs font-semibold text-ink/80";
  return (
    <section className="flex min-w-0 flex-col justify-between gap-2 rounded-lg border border-[#d5dae0] bg-white p-3">
      <h2 className="sr-only">Seguimiento y entrega</h2>
      {estado === "PENDIENTE" && (
        <div className="grid gap-2">
          <p className="m-0 text-xs text-muted">Designa al proveedor que fabricará el mueble para iniciar la elaboración.</p>
          {proveedores.length ? (
            <div className="grid w-full gap-1">
              <label className={label} htmlFor="pedido-proveedor">Proveedor</label>
              <Select id="pedido-proveedor" value={selectedSupplierId} onChange={(event) => setSelectedSupplierId(event.target.value)} required>
                <option value="" disabled>Selecciona un proveedor</option>
                {proveedores.map((supplier) => <option key={supplier.id} value={supplier.id}>{supplier.nombreRazonSocial}</option>)}
              </Select>
            </div>
          ) : <p className="m-0 rounded-lg border border-mahogany/20 bg-mahogany/5 p-2.5 text-xs text-mahogany" role="status">No hay proveedores activos. Pide al administrador que registre uno en Proveedores.</p>}
          <button className={btn} type="button" onClick={advance} disabled={pending || !selectedSupplierId || proveedores.length === 0}>{pending ? "Actualizando…" : "Iniciar elaboración"}</button>
        </div>
      )}
      {estado === "EN_ELABORACION" && (
        <div className="grid gap-2">
          <p className="m-0 text-xs text-muted">El mueble está en fabricación. Márcalo cuando esté terminado.</p>
          <button className={btn} type="button" onClick={advance} disabled={pending}>{pending ? "Actualizando…" : "Marcar listo para entrega"}</button>
        </div>
      )}
      {estado === "LISTO_PARA_ENTREGA" && (
        <div className="grid gap-2">
          <p className="m-0 text-xs text-muted">Confirma la entrega para cancelar el saldo y generar el comprobante final.</p>
          <div className="grid w-full gap-1">
            <label className={label} htmlFor="pedido-comprobante-final">Tipo de comprobante</label>
            <Select id="pedido-comprobante-final" value={receiptType} onChange={(event) => setReceiptType(event.target.value)}>
              <option value="NOTA_VENTA">Nota de venta</option><option value="BOLETA">Boleta</option><option value="FACTURA">Factura</option>
            </Select>
          </div>
          <button className={btn} type="button" onClick={deliver} disabled={pending}>{pending ? "Registrando…" : "Registrar entrega y cancelar saldo"}</button>
        </div>
      )}
      {estado === "ENTREGADO" && (
        <div className="grid gap-2">
          <p className="m-0 text-xs text-muted">El pedido fue entregado y el saldo cancelado.</p>
          {finalSaleId && <Link className="inline-flex h-9 w-fit items-center rounded-lg bg-sage/10 px-3.5 text-xs font-semibold text-sage no-underline transition-colors hover:bg-sage/15" href={`/ventas/${finalSaleId}`}>Ver comprobante final</Link>}
        </div>
      )}
    </section>
  );
}