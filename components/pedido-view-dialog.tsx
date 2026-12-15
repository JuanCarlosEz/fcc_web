"use client";

import Link from "next/link";
import { ActionDialog } from "@/components/action-dialog";
import { PedidoDetailActions } from "@/components/pedido-detail-actions";
import { clientDocumentLabel } from "@/lib/client-document";

type PedidoSupplier = { id: string; nombreRazonSocial: string };
type PedidoViewData = {
  id: string;
  codigo: string;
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

const statusLabels: Record<string, string> = {
  PENDIENTE: "Pendiente",
  EN_ELABORACION: "En elaboración",
  LISTO_PARA_ENTREGA: "Listo para entrega",
  ENTREGADO: "Entregado",
};

function displayDate(value: string, dateOnly = false) {
  const date = new Date(dateOnly ? `${value.slice(0, 10)}T12:00:00` : value);
  return new Intl.DateTimeFormat("es-PE", { dateStyle: "long", timeZone: "America/Lima" }).format(date);
}

function PedidoDetails({ order, proveedores }: { order: PedidoViewData; proveedores: PedidoSupplier[] }) {
  return (
    <div className="grid gap-4">
      <article className="overflow-hidden rounded-xl border border-stone-200 bg-ivory shadow-sm">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-200 p-5"><div><span className="rounded-md bg-sage/10 px-2 py-1 font-mono text-xs text-sage">{order.codigo}</span><h2 className="mb-2 mt-3 text-xl font-semibold text-ink">{order.tipoMueble}</h2><span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${order.estado === "PENDIENTE" ? "bg-amber-100 text-amber-800" : order.estado === "EN_ELABORACION" ? "bg-sky-100 text-sky-800" : order.estado === "LISTO_PARA_ENTREGA" ? "bg-emerald-100 text-emerald-800" : "bg-stone-100 text-stone-700"}`}>{statusLabels[order.estado] ?? order.estado}</span></div>
          <strong className="text-xl font-semibold text-sage">S/ {order.precioAcordado}</strong>
        </header>
        <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
          <section className="min-w-0 rounded-lg bg-stone-50 p-4"><h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">Cliente</h3><p className="mb-1 text-sm"><strong>{order.cliente.nombreRazonSocial}</strong></p><p className="mb-1 text-sm">{clientDocumentLabel(order.cliente.tipoDocumento)}: {order.cliente.numeroDocumento}</p><p className="m-0 text-sm">Teléfono: {order.cliente.telefono}</p></section>
          <section className="grid min-w-0 gap-3 rounded-lg bg-stone-50 p-4 sm:col-span-2"><h3 className="m-0 text-xs font-bold uppercase tracking-wider text-muted">Muebles del pedido ({order.muebles.length})</h3>{order.muebles.map((item, index) => <article className="grid min-w-0 gap-3 rounded-lg border border-stone-200 bg-white p-3 sm:grid-cols-[minmax(0,180px)_minmax(0,1fr)]" key={item.id}><div className="grid min-h-36 place-items-center overflow-hidden rounded-md bg-stone-50">{item.imagenReferenciaUrl ? <img className="max-h-52 w-full object-contain" src={item.imagenReferenciaUrl} alt={`Referencia de ${item.nombre}`} /> : <span className="text-xs text-muted">Sin imagen de referencia</span>}</div><div className="grid content-start gap-2"><div className="flex flex-wrap items-start justify-between gap-2"><h4 className="m-0 text-sm font-semibold text-ink">{index + 1}. {item.nombre}</h4><strong className="text-sm text-sage">S/ {item.precioAcordado}</strong></div><p className="m-0 whitespace-pre-wrap break-words text-sm text-stone-700">{item.especificaciones}</p></div></article>)}</section>
          <section className="min-w-0 rounded-lg bg-stone-50 p-4"><h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">Proveedor de elaboración</h3>{order.proveedor ? <><p className="mb-1 text-sm"><strong>{order.proveedor.nombreRazonSocial}</strong></p><p className="mb-1 text-sm">Teléfono: {order.proveedor.telefono}</p>{order.proveedor.personaContacto && <p className="m-0 text-sm">Contacto: {order.proveedor.personaContacto}</p>}</> : <p className="m-0 text-sm text-muted">Aún no se ha designado un proveedor.</p>}</section>
          <section className="min-w-0 rounded-lg bg-stone-50 p-4"><h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-muted">Pagos</h3><div className="grid gap-2 text-sm"><div className="flex justify-between gap-2"><span>Precio total acordado</span><strong>S/ {order.precioAcordado}</strong></div><div className="flex justify-between gap-2"><span>Adelanto registrado (50 %)</span><strong>S/ {order.anticipo}</strong></div><div className="flex justify-between gap-2 border-t border-stone-200 pt-2"><span>Saldo pendiente</span><strong className="text-sage">S/ {order.saldoPendiente}</strong></div></div></section>
          <section className="min-w-0 rounded-lg bg-stone-50 p-4"><h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">Fechas y responsable</h3><p className="mb-1 text-sm">Entrega acordada: {displayDate(order.fechaEntrega, true)}</p>{order.fechaEntregaReal && <p className="mb-1 text-sm">Entregado: {displayDate(order.fechaEntregaReal)}</p>}<p className="m-0 text-sm">Registró: {order.vendedor}</p></section>
        </div>
      </article>

      <PedidoDetailActions pedidoId={order.id} estado={order.estado} ventaId={order.ventaId} proveedorId={order.proveedorId} proveedores={proveedores} />

      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200 bg-ivory p-4">
        <div><h2 className="m-0 text-base font-semibold text-ink">Recibo del adelanto</h2><p className="mb-0 mt-1 text-sm text-muted">Anticipo recibido al registrar el pedido.</p></div><Link className="rounded-lg border border-sage/30 px-3 py-2 text-sm font-semibold text-sage hover:bg-sage/5" href={`/pedidos/${order.id}/adelanto`}>Ver, imprimir o descargar recibo</Link>
      </section>
    </div>
  );
}

export function PedidoViewDialog({ order, proveedores, open, onClose }: { order: PedidoViewData; proveedores: PedidoSupplier[]; open: boolean; onClose: () => void }) {
  return (
    <ActionDialog
      eyebrow="Seguimiento de pedido"
      title={order.codigo}
      description="Consulta los datos, pagos, proveedor y avance de elaboración."
      size="wide"
      open={open}
      onOpenChange={(nextOpen) => { if (!nextOpen) onClose(); }}
    >
      {() => <PedidoDetails order={order} proveedores={proveedores} />}
    </ActionDialog>
  );
}
