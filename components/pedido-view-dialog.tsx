"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ActionDialog } from "@/components/action-dialog";
import { AdvanceReceiptDialog } from "@/components/advance-receipt-dialog";
import { PedidoDetailActions } from "@/components/pedido-detail-actions";
import { clientDocumentLabel } from "@/lib/client-document";
import { pedidoStatusLabels } from "@/lib/pedido-status";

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

const statusTones: Record<string, { badge: string; dot: string }> = {
  PENDIENTE: { badge: "bg-[#eef0f2] text-ink", dot: "bg-sage/35" },
  EN_ELABORACION: { badge: "bg-sage/10 text-sage", dot: "bg-sage/60" },
  LISTO_PARA_ENTREGA: { badge: "bg-sage text-white", dot: "bg-sage" },
  ENTREGADO: { badge: "bg-[#e3f1e4] text-[#276536]", dot: "bg-[#3f8a4c]" },
};
const steps = ["PENDIENTE", "EN_ELABORACION", "LISTO_PARA_ENTREGA", "ENTREGADO"];

function InfoStrip({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid sm:grid-cols-[130px_minmax(0,1fr)]">
      <h3 className="m-0 flex items-center bg-[#f8f9fa] px-4 py-2.5 text-xs font-semibold text-sage">{title}</h3>
      <dl className="m-0 grid content-center gap-x-4 gap-y-2 px-4 py-2.5 sm:grid-cols-3">{children}</dl>
    </section>
  );
}

function Data({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] text-muted">{label}</dt>
      <dd className="m-0 break-words text-[13px] font-semibold tabular-nums text-ink">{children}</dd>
    </div>
  );
}

function PedidoDetails({ order, proveedores }: { order: PedidoViewData; proveedores: PedidoSupplier[] }) {
  const tone = statusTones[order.estado] ?? { badge: "bg-[#eef0f2] text-ink", dot: "bg-sage" };
  const current = steps.indexOf(order.estado);

  return (
    <div className="grid gap-3 rounded-2xl bg-[#f3f4f6] p-3">
      <div className="rounded-2xl border border-line bg-white px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${tone.badge}`}>
            {pedidoStatusLabels[order.estado] ?? order.estado}
          </span>

        </div>
        <ol className="m-0 mt-3 grid list-none grid-cols-4 gap-1.5 p-0">
          {steps.map((step, index) => (
            <li key={step} aria-current={index === current ? "step" : undefined}>
              <div className={`h-1.5 rounded-full ${index <= current ? statusTones[step].dot : "bg-[#e5e7eb]"}`} />
              <span className={`mt-1 block text-[10px] leading-tight ${index === current ? "font-semibold text-ink" : "text-muted"}`}>{pedidoStatusLabels[step] ?? step}</span>
            </li>
          ))}
        </ol>
      </div>

      <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
        <InfoStrip title="Cliente">
          <Data label="Nombre">{order.cliente.nombreRazonSocial}</Data>
          <Data label={clientDocumentLabel(order.cliente.tipoDocumento)}>{order.cliente.numeroDocumento}</Data>
          <Data label="Teléfono">{order.cliente.telefono}</Data>
        </InfoStrip>
        <InfoStrip title="Proveedor">
          {order.proveedor ? (
            <>
              <Data label="Nombre">{order.proveedor.nombreRazonSocial}</Data>
              <Data label="Teléfono">{order.proveedor.telefono}</Data>
              <Data label="Contacto">{order.proveedor.personaContacto ?? "—"}</Data>
            </>
          ) : <Data label="Elaboración">Sin proveedor designado</Data>}
        </InfoStrip>
        <InfoStrip title="Pagos">
          <Data label="Precio total">S/ {order.precioAcordado}</Data>
          <Data label="Adelanto (50 %)">S/ {order.anticipo}</Data>
          <Data label="Saldo pendiente"><span className="text-sage">S/ {order.saldoPendiente}</span></Data>
        </InfoStrip>
        <InfoStrip title="Fechas">
          <Data label="Entrega acordada">{displayDate(order.fechaEntrega, true)}</Data>
          <Data label="Entregado">{order.fechaEntregaReal ? displayDate(order.fechaEntregaReal) : "—"}</Data>
          <Data label="Registró">{order.vendedor}</Data>
        </InfoStrip>
      </div>

      <section className="overflow-hidden rounded-2xl border border-line bg-white">
        <h3 className="m-0 border-b border-line bg-[#f8f9fa] px-4 py-2.5 text-[13px] font-semibold text-ink">Muebles del pedido <span className="font-normal text-muted">· {order.muebles.length}</span></h3>
        <ul className="m-0 grid list-none divide-y divide-line p-0">
          {order.muebles.map((item) => (
            <li className="flex min-w-0 gap-3 p-3" key={item.id}>
              <div className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-lg border border-line bg-[#f8f9fa]">{item.imagenReferenciaUrl ? <img className="size-full object-contain" src={item.imagenReferenciaUrl} alt={`Referencia de ${item.nombre}`} /> : <span className="text-center text-[11px] text-muted">Sin referencia</span>}</div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="m-0 text-[13px] font-semibold text-ink">{item.nombre}</h4>
                  {order.muebles.length > 1 && <span className="rounded-full bg-[#eef0f2] px-2 py-0.5 text-xs font-semibold tabular-nums text-sage">S/ {item.precioAcordado}</span>}
                </div>
                <p className="m-0 mt-1 whitespace-pre-wrap break-words text-xs leading-5 text-ink/70">{item.especificaciones}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid gap-3 md:grid-cols-2">
        <PedidoDetailActions pedidoId={order.id} estado={order.estado} ventaId={order.ventaId} proveedorId={order.proveedorId} proveedores={proveedores} />

        <section className="grid content-start gap-2.5 rounded-2xl bg-white p-4">
          <h2 className="m-0 text-[13px] font-semibold text-ink">Recibo del adelanto</h2>
          <Link className="inline-flex h-10 w-full max-w-72 items-center justify-center rounded-md bg-sage px-4 text-[13px] font-semibold text-white no-underline shadow-sm hover:bg-sage-dark" href={`/pedidos/${order.id}/adelanto`}>Ver, imprimir o descargar</Link>
        </section>
      </div>
    </div>
  );
}

export function PedidoViewDialog({ order, proveedores, open, onClose }: { order: PedidoViewData; proveedores: PedidoSupplier[]; open: boolean; onClose: () => void }) {
  return (
    <ActionDialog
      eyebrow=""
      title={order.tipoMueble}
      description={`${order.cliente.nombreRazonSocial} · ${order.codigo}`}
      headerAction={<strong className="mr-1 whitespace-nowrap text-lg font-semibold tabular-nums text-sage">S/ {order.precioAcordado}</strong>}
      size="wide"
      open={open}
      onOpenChange={(nextOpen) => { if (!nextOpen) onClose(); }}
    >
      {() => <PedidoDetails order={order} proveedores={proveedores} />}
    </ActionDialog>
  );
}
