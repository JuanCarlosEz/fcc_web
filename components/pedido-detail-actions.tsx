"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { advancePedidoStatusAction, deliverPedidoAction } from "@/app/pedidos/actions";
import { useToast } from "@/components/toast-provider";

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

  return (
    <section className="grid gap-3 rounded-xl border border-stone-200 bg-ivory p-5 shadow-sm">
      <h2 className="m-0 text-base font-semibold text-ink">Seguimiento y entrega</h2>
      {estado === "PENDIENTE" && <div className="grid max-w-lg gap-3">
        <p className="m-0 text-sm text-muted">Designa al proveedor que fabricará el mueble antes de iniciar la elaboración.</p>
        {proveedores.length ? <label className="grid gap-1.5 text-xs font-semibold text-stone-600" htmlFor="pedido-proveedor">Proveedor<select className="h-10 rounded-lg border border-stone-300 bg-white px-3 text-sm font-normal text-ink outline-none focus:border-sage focus:ring-2 focus:ring-sage/20" id="pedido-proveedor" value={selectedSupplierId} onChange={(event) => setSelectedSupplierId(event.target.value)} required><option value="" disabled>Selecciona un proveedor</option>{proveedores.map((supplier) => <option key={supplier.id} value={supplier.id}>{supplier.nombreRazonSocial}</option>)}</select></label> : <p className="m-0 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="status">No hay proveedores activos. Solicita al administrador que registre uno en el módulo Proveedores.</p>}
        <button className="min-h-10 w-fit rounded-lg bg-sage px-4 text-sm font-semibold text-white transition hover:bg-walnut disabled:opacity-60" type="button" onClick={advance} disabled={pending || !selectedSupplierId || proveedores.length === 0}>{pending ? "Actualizando…" : "Iniciar elaboración"}</button>
      </div>}
      {estado === "EN_ELABORACION" && <button className="min-h-10 w-fit rounded-lg bg-sage px-4 text-sm font-semibold text-white transition hover:bg-walnut disabled:opacity-60" type="button" onClick={advance} disabled={pending}>{pending ? "Actualizando…" : "Marcar listo para entrega"}</button>}
      {estado === "LISTO_PARA_ENTREGA" && (
        <div className="grid max-w-lg gap-3">
          <p className="m-0 text-sm text-muted">Confirma la entrega para cancelar el saldo pendiente y generar el comprobante final.</p>
          <label className="grid gap-1.5 text-xs font-semibold text-stone-600" htmlFor="pedido-comprobante-final">Tipo de comprobante</label>
          <select className="h-10 rounded-lg border border-stone-300 bg-white px-3 text-sm text-ink outline-none focus:border-sage focus:ring-2 focus:ring-sage/20" id="pedido-comprobante-final" value={receiptType} onChange={(event) => setReceiptType(event.target.value)}>
            <option value="NOTA_VENTA">Nota de venta</option><option value="BOLETA">Boleta</option><option value="FACTURA">Factura</option>
          </select>
          <button className="min-h-10 w-fit rounded-lg bg-sage px-4 text-sm font-semibold text-white transition hover:bg-walnut disabled:opacity-60" type="button" onClick={deliver} disabled={pending}>{pending ? "Registrando entrega…" : "Registrar entrega y cancelar saldo"}</button>
        </div>
      )}
      {estado === "ENTREGADO" && finalSaleId && <Link className="w-fit rounded-lg bg-sage/10 px-4 py-2.5 text-sm font-semibold text-sage hover:bg-sage/15" href={`/ventas/${finalSaleId}`}>Ver comprobante final</Link>}
    </section>
  );
}
