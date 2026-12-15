"use client";

import Link from "next/link";
import { useCallback, useRef, useState } from "react";
import { PedidoViewDialog } from "@/components/pedido-view-dialog";

type PedidoRow = {
  id: string;
  codigo: string;
  tipoMueble: string;
  estado: string;
  precioAcordado: string;
  anticipo: string;
  saldoPendiente: string;
  fechaEntrega: string;
  fechaEntregaReal: string | null;
  proveedorId: string | null;
  especificaciones: string;
  imagenReferenciaUrl: string | null;
  muebles: { id: string; nombre: string; especificaciones: string; imagenReferenciaUrl: string | null; precioAcordado: string }[];
  cliente: { nombreRazonSocial: string; tipoDocumento: string; numeroDocumento: string; telefono: string };
  vendedor: string;
  proveedor: { id: string; nombreRazonSocial: string; telefono: string; personaContacto: string | null } | null;
  ventaId: string | null;
};

const labels: Record<string, string> = {
  PENDIENTE: "Pendiente",
  EN_ELABORACION: "En elaboración",
  LISTO_PARA_ENTREGA: "Listo para entrega",
  ENTREGADO: "Entregado",
};

export function PedidosTable({ orders, filters, proveedores }: { orders: PedidoRow[]; filters: { buscar: string; estado: string; entregaDesde: string; entregaHasta: string }; proveedores: { id: string; nombreRazonSocial: string }[] }) {
  const hasFilters = Boolean(filters.buscar || filters.estado || filters.entregaDesde || filters.entregaHasta);
  const statusHref = (status: string) => {
    const params = new URLSearchParams();
    if (filters.buscar) params.set("buscar", filters.buscar);
    if (status) params.set("estado", status);
    if (filters.entregaDesde) params.set("entregaDesde", filters.entregaDesde);
    if (filters.entregaHasta) params.set("entregaHasta", filters.entregaHasta);
    const query = params.toString();
    return query ? `/pedidos?${query}` : "/pedidos";
  };
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const returnFocusRef = useRef<HTMLTableRowElement | null>(null);
  const closeDialog = useCallback(() => {
    setSelectedOrderId(null);
    window.requestAnimationFrame(() => returnFocusRef.current?.focus());
  }, []);
  const selectedOrder = selectedOrderId ? orders.find((order) => order.id === selectedOrderId) : null;
  return (
    <>
    <form className="mb-3 grid grid-cols-1 items-end gap-3 rounded-xl border border-stone-200 bg-ivory p-4 shadow-sm sm:grid-cols-2 xl:grid-cols-[minmax(200px,1.5fr)_minmax(145px,1fr)_repeat(2,minmax(145px,1fr))_auto]" method="get" action="/pedidos" aria-label="Filtrar pedidos">
      <label className="grid min-w-0 gap-1.5 text-xs font-semibold text-stone-600">Cliente o mueble<input className="h-10 min-w-0 rounded-lg border border-stone-300 bg-white px-3 text-sm font-normal text-ink outline-none focus:border-sage focus:ring-2 focus:ring-sage/20" name="buscar" type="search" maxLength={120} placeholder="Nombre de cliente o mueble" defaultValue={filters.buscar} /></label>
      <label className="grid min-w-0 gap-1.5 text-xs font-semibold text-stone-600">Estado<select className="h-10 min-w-0 rounded-lg border border-stone-300 bg-white px-3 text-sm font-normal text-ink outline-none focus:border-sage focus:ring-2 focus:ring-sage/20" name="estado" defaultValue={filters.estado}><option value="">Todos los estados</option>{Object.keys(labels).map((status) => <option key={status} value={status}>{labels[status]}</option>)}</select></label>
      <label className="grid min-w-0 gap-1.5 text-xs font-semibold text-stone-600">Entrega desde<input className="h-10 min-w-0 rounded-lg border border-stone-300 bg-white px-3 text-sm font-normal text-ink outline-none focus:border-sage focus:ring-2 focus:ring-sage/20" type="date" name="entregaDesde" defaultValue={filters.entregaDesde} max={filters.entregaHasta || undefined} /></label>
      <label className="grid min-w-0 gap-1.5 text-xs font-semibold text-stone-600">Entrega hasta<input className="h-10 min-w-0 rounded-lg border border-stone-300 bg-white px-3 text-sm font-normal text-ink outline-none focus:border-sage focus:ring-2 focus:ring-sage/20" type="date" name="entregaHasta" defaultValue={filters.entregaHasta} min={filters.entregaDesde || undefined} /></label>
      <div className="flex items-center gap-3"><button className="min-h-10 rounded-lg bg-sage px-4 text-sm font-semibold text-white hover:bg-walnut" type="submit">Filtrar</button>{hasFilters && <Link className="text-sm font-semibold text-sage hover:underline" href="/pedidos">Limpiar</Link>}</div>
    </form>
    <nav className="mb-4 flex flex-wrap gap-2" aria-label="Filtrar pedidos por estado">
      {[{ value: "", label: "Todos" }, ...Object.entries(labels).map(([value, label]) => ({ value, label }))].map(({ value, label }) => {
        const active = filters.estado === value;
        return <Link key={value || "todos"} href={statusHref(value)} aria-current={active ? "page" : undefined} className={`inline-flex min-h-9 items-center justify-center rounded-full border px-4 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2 ${active ? "border-sage bg-sage text-white shadow-sm" : "border-stone-300 bg-white text-stone-700 hover:border-sage/50 hover:bg-sage/5 hover:text-sage"}`}>{label}</Link>;
      })}
    </nav>
    <p className="mb-3 text-sm text-muted" role="status">{orders.length} {orders.length === 1 ? "pedido encontrado" : "pedidos encontrados"}</p>
    {!orders.length ? <div className="rounded-xl border border-dashed border-stone-300 bg-ivory p-8 text-center"><strong className="text-sm font-semibold text-ink">{hasFilters ? "No se encontraron pedidos con esos filtros." : "Aún no hay pedidos registrados."}</strong><p className="mb-0 mt-2 text-sm text-muted">{hasFilters ? "Prueba con otro cliente, mueble, estado o fecha de entrega." : "Registra el pedido de un mueble a medida para comenzar."}</p></div> : <div className="overflow-x-auto rounded-xl border border-stone-200 bg-ivory shadow-sm">
      <table className="w-full min-w-[900px] table-fixed border-collapse text-left">
        <thead><tr className="border-b border-stone-200 bg-stone-50 text-[10px] uppercase tracking-wider text-muted"><th className="w-[13%] px-3 py-3">Código</th><th className="w-[17%] px-3 py-3">Cliente</th><th className="w-[17%] px-3 py-3">Mueble</th><th className="w-[13%] px-3 py-3">Estado</th><th className="w-[12%] px-3 py-3">Entrega</th><th className="w-[10%] px-3 py-3">Precio</th><th className="w-[9%] px-3 py-3">Adelanto</th><th className="w-[9%] px-3 py-3">Saldo</th></tr></thead>
        <tbody>{orders.map((order) => (
          <tr
            key={order.id}
            className="cursor-pointer border-b border-stone-100 text-sm text-stone-700 transition-colors last:border-0 hover:bg-sage/5 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sage"
            tabIndex={0}
            aria-haspopup="dialog"
            aria-label={`Ver pedido ${order.codigo} de ${order.cliente.nombreRazonSocial}`}
            onClick={(event) => { returnFocusRef.current = event.currentTarget; setSelectedOrderId(order.id); }}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                returnFocusRef.current = event.currentTarget;
                setSelectedOrderId(order.id);
              }
            }}
          >
            <td className="break-all px-3 py-3 align-middle font-mono text-xs text-muted" data-label="Código" title={order.codigo}>{order.codigo}</td>
            <td className="break-words px-3 py-3 align-middle font-medium text-ink" data-label="Cliente">{order.cliente.nombreRazonSocial}</td>
            <td className="break-words px-3 py-3 align-middle" data-label="Mueble">{order.tipoMueble}</td>
            <td className="px-3 py-3 align-middle" data-label="Estado"><span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${order.estado === "PENDIENTE" ? "bg-amber-100 text-amber-800" : order.estado === "EN_ELABORACION" ? "bg-sky-100 text-sky-800" : order.estado === "LISTO_PARA_ENTREGA" ? "bg-emerald-100 text-emerald-800" : "bg-stone-100 text-stone-700"}`}>{labels[order.estado]}</span></td>
            <td className="px-3 py-3 align-middle text-xs" data-label="Entrega">{new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeZone: "America/Lima" }).format(new Date(`${order.fechaEntrega}T12:00:00`))}</td>
            <td className="whitespace-nowrap px-3 py-3 align-middle text-xs" data-label="Precio">S/ {order.precioAcordado}</td>
            <td className="whitespace-nowrap px-3 py-3 align-middle text-xs" data-label="Adelanto">S/ {order.anticipo}</td>
            <td className="whitespace-nowrap px-3 py-3 align-middle text-xs font-semibold text-ink" data-label="Saldo">S/ {order.saldoPendiente}</td>
          </tr>
        ))}</tbody>
      </table>
    </div>}
    {selectedOrder && <PedidoViewDialog order={selectedOrder} proveedores={proveedores} open onClose={closeDialog} />}
    </>
  );
}
