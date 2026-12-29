"use client";

import type { ReactNode } from "react";
import { ActionDialog } from "@/components/action-dialog";
import { AdvanceReceiptDialog } from "@/components/advance-receipt-dialog";
import { PedidoDetailActions } from "@/components/pedido-detail-actions";
import { clientDocumentLabel } from "@/lib/client-document";
import { pedidoBadge, pedidoStatusLabels } from "@/lib/pedido-status";

type PedidoSupplier = { id: string; nombreRazonSocial: string };
type PedidoViewData = {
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

function InfoCard({ title, iconPath, children }: { title: string; iconPath: string; children: ReactNode }) {
  return (
    <section className="min-w-0 rounded-lg border border-line bg-white p-3">
      <header className="mb-2 flex items-center gap-1.5 border-b border-line pb-2 text-sage">
        <svg className="size-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d={iconPath} />
        </svg>
        <h3 className="m-0 text-[11px] font-semibold uppercase tracking-[.06em] text-ink">{title}</h3>
      </header>
      {children}
    </section>
  );
}

function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] text-muted">{label}</dt>
      <dd className="m-0 break-words text-[13px] font-semibold tabular-nums text-ink">{children}</dd>
    </div>
  );
}

function PedidoDetails({ order, proveedores }: { order: PedidoViewData; proveedores: PedidoSupplier[] }) {
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span className={pedidoBadge(order.estado)}>{pedidoStatusLabels[order.estado] ?? order.estado}</span>
          <span className="truncate text-[13px] font-semibold text-ink">{order.tipoMueble}</span>
        </div>
        <strong className="text-xl font-semibold tabular-nums text-ink">S/ {order.precioAcordado}</strong>
      </div>

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <InfoCard title="Cliente" iconPath="M20 21a8 8 0 0 0-16 0M12 13a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z">
          <p className="m-0 mb-2 break-words text-sm font-semibold text-ink">{order.cliente.nombreRazonSocial}</p>
          <dl className="m-0 grid gap-1.5 text-[13px]">
            <InfoRow label={clientDocumentLabel(order.cliente.tipoDocumento)}>{order.cliente.numeroDocumento}</InfoRow>
            <InfoRow label="Teléfono">{order.cliente.telefono}</InfoRow>
          </dl>
        </InfoCard>

        <InfoCard title="Proveedor de elaboración" iconPath="M3 21V10l6 4v-4l6 4V5h6v16H3Z">
          {order.proveedor ? (
            <>
              <p className="m-0 mb-2 break-words text-sm font-semibold text-ink">{order.proveedor.nombreRazonSocial}</p>
              <dl className="m-0 grid gap-1.5 text-[13px]">
                <InfoRow label="Teléfono">{order.proveedor.telefono}</InfoRow>
                {order.proveedor.personaContacto && <InfoRow label="Contacto">{order.proveedor.personaContacto}</InfoRow>}
              </dl>
            </>
          ) : (
            <p className="m-0 rounded-md border border-dashed border-mahogany/30 bg-mahogany/5 p-3 text-center text-xs text-mahogany">Aún no se ha designado un proveedor.</p>
          )}
        </InfoCard>

        <InfoCard title="Pagos" iconPath="M3 6h18v12H3V6Zm0 4h18M7 15h4">
          <dl className="m-0 grid gap-1.5 text-[13px]">
            <InfoRow label="Precio total">S/ {order.precioAcordado}</InfoRow>
            <InfoRow label="Adelanto (50 %)">S/ {order.anticipo}</InfoRow>
            <div className="flex items-center justify-between gap-2 rounded-md bg-sage px-2.5 py-1.5 text-white">
              <dt className="text-xs font-semibold">Saldo pendiente</dt>
              <dd className="m-0 text-sm font-bold tabular-nums">S/ {order.saldoPendiente}</dd>
            </div>
          </dl>
        </InfoCard>

        <InfoCard title="Fechas y responsable" iconPath="M4 5h16v16H4V5Zm0 5h16M8 3v4m8-4v4">
          <dl className="m-0 grid gap-1.5 text-[13px]">
            <InfoRow label="Entrega acordada">{displayDate(order.fechaEntrega, true)}</InfoRow>
            {order.fechaEntregaReal && <InfoRow label="Entregado">{displayDate(order.fechaEntregaReal)}</InfoRow>}
            <InfoRow label="Registró">{order.vendedor}</InfoRow>
          </dl>
        </InfoCard>
      </div>

      <section className="rounded-lg border border-line bg-white">
        <h3 className="m-0 border-b border-line px-3 py-2 text-[13px] font-semibold text-ink">Muebles del pedido <span className="font-normal text-muted">· {order.muebles.length}</span></h3>
        <ul className="m-0 grid list-none divide-y divide-line p-0">
          {order.muebles.map((item, index) => (
            <li className="grid min-w-0 gap-3 p-3 sm:grid-cols-[96px_minmax(0,1fr)]" key={item.id}>
              <div className="grid h-24 place-items-center overflow-hidden rounded-md border border-line bg-[#f8f9fa]">{item.imagenReferenciaUrl ? <img className="size-full object-contain" src={item.imagenReferenciaUrl} alt={`Referencia de ${item.nombre}`} /> : <span className="px-2 text-center text-[11px] text-muted">Sin referencia</span>}</div>
              <div className="grid min-w-0 content-start gap-1">
                <div className="flex flex-wrap items-start justify-between gap-2"><h4 className="m-0 text-[13px] font-semibold text-ink">{index + 1}. {item.nombre}</h4><strong className="text-[13px] font-semibold tabular-nums text-sage">S/ {item.precioAcordado}</strong></div>
                <p className="m-0 whitespace-pre-wrap break-words text-xs leading-5 text-ink/70">{item.especificaciones}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid gap-2 md:grid-cols-2">
      <PedidoDetailActions pedidoId={order.id} estado={order.estado} ventaId={order.ventaId} proveedorId={order.proveedorId} proveedores={proveedores} />

      <section className="flex flex-col items-start justify-between gap-2 rounded-lg border border-line bg-white p-3">
        <div>
          <h2 className="m-0 text-[13px] font-semibold text-ink">Recibo del adelanto</h2>
          <p className="m-0 mt-1 text-xs text-muted">Anticipo recibido al registrar el pedido.</p>
        </div>
        <AdvanceReceiptDialog order={{ codigo: order.codigo, creadoEn: order.creadoEn, tipoMueble: order.tipoMueble, muebles: order.muebles.map((item) => ({ nombre: item.nombre, precioAcordado: item.precioAcordado })), cliente: order.cliente, vendedor: order.vendedor, precioAcordado: order.precioAcordado, anticipo: order.anticipo, saldoPendiente: order.saldoPendiente, fechaEntrega: order.fechaEntrega }} />
      </section>
    </div>
    </div>
  );
}

export function PedidoViewDialog({ order, proveedores, open, onClose }: { order: PedidoViewData; proveedores: PedidoSupplier[]; open: boolean; onClose: () => void }) {
  return (
    <ActionDialog
      eyebrow=""
      title={order.codigo}
      description="Seguimiento de pedido"
      size="wide"
      open={open}
      onOpenChange={(nextOpen) => { if (!nextOpen) onClose(); }}
    >
      {() => <PedidoDetails order={order} proveedores={proveedores} />}
    </ActionDialog>
  );
}
