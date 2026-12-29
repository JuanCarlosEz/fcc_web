"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Calendar, CalendarClock, ChevronDown, CircleDot, Search, X } from "lucide-react";
import { PedidoViewDialog } from "@/components/pedido-view-dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { pedidoBadge, pedidoStatusLabels } from "@/lib/pedido-status";

type PedidoRow = {
  id: string;
  codigo: string;
  creadoEn: string;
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

type Filters = { buscar: string; estado: string; entregaDesde: string; entregaHasta: string };

const iconPad = { paddingLeft: "2.25rem", paddingRight: "2.25rem" } as const;
const iconLeft = "pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8b9298]";
const iconRight = "pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-[#8b9298]";
const th = "px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[.08em] text-muted";

function buildUrl(values: Filters) {
  const params = new URLSearchParams();
  if (values.buscar.trim()) params.set("buscar", values.buscar.trim());
  if (values.estado) params.set("estado", values.estado);
  if (values.entregaDesde) params.set("entregaDesde", values.entregaDesde);
  if (values.entregaHasta) params.set("entregaHasta", values.entregaHasta);
  const query = params.toString();
  return query ? `/pedidos?${query}` : "/pedidos";
}

export function PedidosTable({ orders, filters, proveedores }: { orders: PedidoRow[]; filters: Filters; proveedores: { id: string; nombreRazonSocial: string }[] }) {
  const router = useRouter();
  const hasFilters = Boolean(filters.buscar || filters.estado || filters.entregaDesde || filters.entregaHasta);
  const [search, setSearch] = useState(filters.buscar);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const returnFocusRef = useRef<HTMLTableRowElement | null>(null);
  const closeDialog = useCallback(() => {
    setSelectedOrderId(null);
    window.requestAnimationFrame(() => returnFocusRef.current?.focus());
  }, []);
  const selectedOrder = selectedOrderId ? orders.find((order) => order.id === selectedOrderId) : null;

  function apply(next: Partial<Filters>) {
    router.push(buildUrl({ ...filters, buscar: search, ...next }));
  }

  useEffect(() => {
    if (search.trim() === filters.buscar) return;
    const timer = window.setTimeout(() => router.push(buildUrl({ ...filters, buscar: search })), 500);
    return () => window.clearTimeout(timer);
  }, [search, filters, router]);

  return (
    <div className="grid min-w-0 gap-3">
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center" role="search" aria-label="Filtrar pedidos">
        <div className="relative min-w-0 flex-1">
          <label className="sr-only" htmlFor="pedidos-buscar">Buscar cliente o mueble</label>
          <Search className={iconLeft} strokeWidth={1.75} aria-hidden="true" />
          <Input id="pedidos-buscar" style={{ paddingLeft: "2.25rem" }} type="search" maxLength={120} placeholder="Buscar por cliente o mueble…" value={search} onChange={(event) => setSearch(event.target.value)} />
        </div>
        <div className="relative lg:w-52">
          <label className="sr-only" htmlFor="pedidos-estado">Estado</label>
          <CircleDot className={iconLeft} strokeWidth={1.75} aria-hidden="true" />
          <Select id="pedidos-estado" style={iconPad} value={filters.estado} onChange={(event) => apply({ estado: event.target.value })}>
            <option value="">Todos los estados</option>
            {Object.entries(pedidoStatusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </Select>
          <ChevronDown className={iconRight} strokeWidth={1.75} aria-hidden="true" />
        </div>
        <div className="relative lg:w-48">
          <label className="sr-only" htmlFor="pedidos-desde">Entrega desde</label>
          <Calendar className={iconLeft} strokeWidth={1.75} aria-hidden="true" />
          <Input id="pedidos-desde" style={{ paddingLeft: "2.25rem" }} type="date" title="Entrega desde" max={filters.entregaHasta || undefined} value={filters.entregaDesde} onChange={(event) => apply({ entregaDesde: event.target.value })} />
        </div>
        <div className="relative lg:w-48">
          <label className="sr-only" htmlFor="pedidos-hasta">Entrega hasta</label>
          <CalendarClock className={iconLeft} strokeWidth={1.75} aria-hidden="true" />
          <Input id="pedidos-hasta" style={{ paddingLeft: "2.25rem" }} type="date" title="Entrega hasta" min={filters.entregaDesde || undefined} value={filters.entregaHasta} onChange={(event) => apply({ entregaHasta: event.target.value })} />
        </div>
        {hasFilters && (
          <Link className="inline-flex h-10 shrink-0 items-center justify-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-sage no-underline transition-colors hover:bg-sage/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage" href="/pedidos"><X className="size-3.5" strokeWidth={2} aria-hidden="true" /> Limpiar</Link>
        )}
        <span className="shrink-0 px-1 text-xs font-medium tabular-nums text-[#6b7280]" role="status">{orders.length} {orders.length === 1 ? "pedido" : "pedidos"}</span>
      </div>

      {!orders.length ? (
        <div className="grid place-items-center gap-1 rounded-card border border-dashed border-line bg-white px-6 py-10 text-center">
          <strong className="text-sm font-semibold text-ink">{hasFilters ? "No se encontraron pedidos con esos filtros" : "Aún no hay pedidos registrados"}</strong>
          <p className="m-0 text-xs text-muted">{hasFilters ? "Prueba con otro cliente, mueble, estado o fecha de entrega." : "Registra el pedido de un mueble a medida para comenzar."}</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-card border border-line bg-white shadow-card">
          <table className="w-full min-w-[900px] border-collapse text-left">
            <thead><tr className="border-b border-line bg-[#f8f9fa]"><th className={th} scope="col">Código</th><th className={th} scope="col">Cliente</th><th className={th} scope="col">Mueble</th><th className={th} scope="col">Estado</th><th className={th} scope="col">Entrega</th><th className={`${th} text-right`} scope="col">Precio</th><th className={`${th} text-right`} scope="col">Adelanto</th><th className={`${th} text-right`} scope="col">Saldo</th></tr></thead>
            <tbody>
              {orders.map((order) => (
                <tr
                  key={order.id}
                  className="cursor-pointer border-b border-line/70 text-[13px] text-ink/80 transition-colors last:border-0 hover:bg-[#f8f9fa] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sage"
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
                  <td className="whitespace-nowrap px-4 py-2.5 align-middle font-mono text-xs text-muted" title={order.codigo}>{order.codigo}</td>
                  <td className="px-4 py-2.5 align-middle">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#e6eef2] text-xs font-semibold text-sage" aria-hidden="true">{order.cliente.nombreRazonSocial.trim().charAt(0).toUpperCase()}</span>
                      <span className="truncate font-semibold text-ink">{order.cliente.nombreRazonSocial}</span>
                    </div>
                  </td>
                  <td className="max-w-48 truncate px-4 py-2.5 align-middle" title={order.tipoMueble}>{order.tipoMueble}</td>
                  <td className="px-4 py-2.5 align-middle"><span className={pedidoBadge(order.estado)}>{pedidoStatusLabels[order.estado] ?? order.estado}</span></td>
                  <td className="whitespace-nowrap px-4 py-2.5 align-middle text-xs tabular-nums">{new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeZone: "America/Lima" }).format(new Date(`${order.fechaEntrega}T12:00:00`))}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right align-middle text-xs tabular-nums">S/ {order.precioAcordado}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right align-middle text-xs tabular-nums">S/ {order.anticipo}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right align-middle text-xs font-semibold tabular-nums text-ink">S/ {order.saldoPendiente}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {selectedOrder && <PedidoViewDialog order={selectedOrder} proveedores={proveedores} open onClose={closeDialog} />}
    </div>
  );
}
