"use client";

import { useState } from "react";
import { ActionDialog } from "@/components/action-dialog";
import { AdvanceReceiptDialog } from "@/components/advance-receipt-dialog"; // ajusta la ruta si tu archivo se llama distinto
import { PedidoDetailActions } from "@/components/pedido-detail-actions";
import { clientDocumentLabel } from "@/lib/client-document";
import { pedidoBadge, pedidoStatusLabels } from "@/lib/pedido-status";

export type PedidoSupplier = { id: string; nombreRazonSocial: string };
export type PedidoViewData = {
  id: string;
  codigo: string;
  creadoEn: string;
  tipoMueble: string;
  especificaciones: string;
  imagenReferenciaUrl: string | null;
  muebles: { id: string; nombre: string; especificaciones: string; imagenReferenciaUrl: string | null; precioAcordado: string }[];
  estado: string;
  precioAcordado: string;
  anticipo: string;
  saldoPendiente: string;
  fechaEntrega: string;
  fechaEntregaReal: string | null;
  proveedorId: string | null;
  cliente: { nombreRazonSocial: string; tipoDocumento: string; numeroDocumento: string; telefono: string };
  vendedor: string;
  proveedor: { id: string; nombreRazonSocial: string; telefono: string; personaContacto: string | null } | null;
  ventaId: string | null;
};

function displayDate(value: string, dateOnly = false) {
  const date = new Date(dateOnly ? `${value.slice(0, 10)}T12:00:00` : value);
  return new Intl.DateTimeFormat("es-PE", { dateStyle: "long", timeZone: "America/Lima" }).format(date);
}

function PedidoDetails({ order, proveedores, onReceipt }: { order: PedidoViewData; proveedores: PedidoSupplier[]; onReceipt: () => void }) {
  const furniture = order.muebles.length ? order.muebles : [{ id: order.id, nombre: order.tipoMueble, especificaciones: order.especificaciones, imagenReferenciaUrl: order.imagenReferenciaUrl, precioAcordado: order.precioAcordado }];
  const [selectedId, setSelectedId] = useState(furniture[0].id);
  const selected = furniture.find((item) => item.id === selectedId) ?? furniture[0];
  const anyImage = furniture.some((item) => item.imagenReferenciaUrl);
  const box = "rounded-lg border border-[#d5dae0] bg-white";
  const small = "m-0 text-xs text-muted";
  const strong = "m-0 break-words text-[13px] font-semibold text-ink";

  const product = (
    <section className={`${box} flex min-w-0 flex-1 flex-col overflow-hidden`}>
      {selected.imagenReferenciaUrl && (
        <a className="relative block min-h-[240px] flex-1" href={selected.imagenReferenciaUrl} target="_blank" rel="noreferrer" title="Ver imagen completa">
          <img className="absolute inset-0 size-full object-cover" src={selected.imagenReferenciaUrl} alt={`Referencia de ${selected.nombre}`} />
        </a>
      )}
      <div className="grid gap-1.5 px-3 py-2">
        {furniture.length > 1 && (
          <div className="flex flex-wrap gap-1.5" aria-label="Muebles del pedido">
            {furniture.map((item) => (
              <button key={item.id} type="button" aria-pressed={item.id === selected.id} onClick={() => setSelectedId(item.id)} className={`rounded-lg border-0 px-2.5 py-1 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage ${item.id === selected.id ? "bg-[#e6eef2] text-sage" : "bg-transparent text-muted hover:text-sage"}`}>
                {item.nombre}
              </button>
            ))}
          </div>
        )}
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="m-0 break-words text-base font-semibold text-ink">{selected.nombre}</h3>
          {furniture.length > 1 && <span className="whitespace-nowrap text-xs tabular-nums text-muted">S/ {selected.precioAcordado}</span>}
        </div>
        <p className="m-0 max-h-24 overflow-y-auto whitespace-pre-wrap break-words text-xs leading-5 text-muted">{selected.especificaciones}</p>
        {!selected.imagenReferenciaUrl && <p className={`${small} italic`}>Sin imagen</p>}
      </div>
    </section>
  );

  const heading = "m-0 text-[11px] font-semibold uppercase tracking-[.08em] text-muted";

  const info = (
    <section className="grid grid-cols-2 gap-x-3 gap-y-2 rounded-lg bg-[#f8f9fa] p-3">
      <div className="col-span-2 min-w-0 border-b border-line pb-2">
        <p className={heading}>Cliente</p>
        <p className={strong}>{order.cliente.nombreRazonSocial}</p>
        <p className={small}>{clientDocumentLabel(order.cliente.tipoDocumento)} {order.cliente.numeroDocumento} · {order.cliente.telefono}</p>
      </div>
      <div className="min-w-0" title={`Registró: ${order.vendedor}`}>
        <p className={heading}>{order.fechaEntregaReal ? "Entregado" : "Entrega"}</p>
        <p className={strong}>{order.fechaEntregaReal ? displayDate(order.fechaEntregaReal) : displayDate(order.fechaEntrega, true)}</p>
      </div>
      <div className="min-w-0">
        <p className={heading}>Proveedor</p>
        <p className={strong}>{order.proveedor?.nombreRazonSocial ?? "Sin asignar"}</p>
        {order.proveedor && <p className={small}>{order.proveedor.telefono}{order.proveedor.personaContacto ? ` · ${order.proveedor.personaContacto}` : ""}</p>}
      </div>
    </section>
  );

  return (
    <div className="grid gap-2 lg:grid-cols-2">
      <div className="flex min-w-0 flex-col gap-2">{product}{!anyImage && info}</div>
      <div className="flex min-w-0 flex-col gap-2">
        {anyImage && info}
        <section className="grid gap-2 rounded-lg bg-[#f8f9fa] p-3">
          <dl className="m-0 grid grid-cols-3 divide-x divide-line">
            {([["Total", order.precioAcordado, true], ["Adelanto", order.anticipo, false], ["Saldo", order.saldoPendiente, false]] as const).map(([label, value, highlight]) => (
              <div className="min-w-0 px-3 first:pl-0 last:pr-0" key={label}>
                <dt className={heading}>{label}</dt>
                <dd className={`m-0 break-words text-base font-semibold tabular-nums ${highlight ? "text-sage" : "text-ink"}`}>S/ {value}</dd>
              </div>
            ))}
          </dl>
          <button className="h-9 w-full rounded-lg border border-[#d5dae0] bg-white text-xs font-semibold text-sage hover:bg-[#f3f4f6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage" type="button" onClick={onReceipt}>Ver, imprimir o descargar</button>
        </section>
        <div className="grid flex-1">
          <PedidoDetailActions pedidoId={order.id} estado={order.estado} ventaId={order.ventaId} proveedorId={order.proveedorId} proveedores={proveedores} />
        </div>
      </div>
    </div>
  );
}

export function PedidoViewDialog({ order, proveedores, open, onClose }: { order: PedidoViewData; proveedores: PedidoSupplier[]; open: boolean; onClose: () => void }) {
  const [showReceipt, setShowReceipt] = useState(false);
  const receipt = {
    ...order,
    fechaEntrega: order.fechaEntrega.slice(0, 10),
    saldoPendiente: (Number(order.precioAcordado) - Number(order.anticipo)).toFixed(2),
  };

  return (
    <>
      <ActionDialog
        eyebrow=""
        title="Detalle del pedido"
        description={order.codigo}
        headerAction={<span className={pedidoBadge(order.estado)}>{pedidoStatusLabels[order.estado] ?? order.estado}</span>}
        size="wide"
        open={open && !showReceipt}
        onOpenChange={(nextOpen) => { if (!nextOpen && !showReceipt) onClose(); }}
      >
        {() => <PedidoDetails order={order} proveedores={proveedores} onReceipt={() => setShowReceipt(true)} />}
      </ActionDialog>
      {showReceipt && <AdvanceReceiptDialog order={receipt} open onOpenChange={(nextOpen) => { if (!nextOpen) setShowReceipt(false); }} />}
    </>
  );
}
