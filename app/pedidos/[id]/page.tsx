import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { ModulePage } from "@/components/module-page";
import { PedidoDetailActions } from "@/components/pedido-detail-actions";
import { AdvanceReceiptDialog } from "@/components/advance-receipt-dialog";
import { prisma } from "@/lib/prisma";
import { clientDocumentLabel } from "@/lib/client-document";
import { pedidoBadge, pedidoStatusLabels } from "@/lib/pedido-status";

export const instant = false;

const statusLabels: Record<string, string> = {
  PENDIENTE: "Pendiente",
  EN_ELABORACION: "En elaboración",
  LISTO_PARA_ENTREGA: "Listo para entrega",
  ENTREGADO: "Entregado",
};

export default async function PedidoDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (!["ADMINISTRADOR", "VENDEDOR"].includes(session.user.role)) redirect("/inicio");
  const { id } = await params;
  const [pedido, proveedores] = await Promise.all([
    prisma.pedido.findUnique({
      where: { id },
      include: {
        cliente: { select: { nombreRazonSocial: true, tipoDocumento: true, numeroDocumento: true, telefono: true } },
        vendedor: { select: { nombre: true, apellidos: true } },
        proveedor: { select: { id: true, nombreRazonSocial: true, telefono: true, personaContacto: true } },
        muebles: { select: { id: true, nombre: true, especificaciones: true, imagenReferenciaUrl: true, precioAcordado: true } },
        venta: { select: { id: true } },
      },
    }),
    prisma.proveedor.findMany({ where: { activo: true }, select: { id: true, nombreRazonSocial: true }, orderBy: { nombreRazonSocial: "asc" } }),
  ]);
  if (!pedido) notFound();

  return (
    <ModulePage title="Detalle del pedido" activeHref="/pedidos"  toolbar={<Link className="rounded-md px-3 py-2 text-[13px] font-semibold text-sage no-underline hover:bg-[#f3f4f6]" href="/pedidos">Volver a pedidos</Link>}>
      <div className="grid gap-4">
        <article className="overflow-hidden rounded-card border border-line bg-white shadow-sm">
          <header className="flex flex-wrap items-start justify-between gap-4 border-b border-line p-5"><div><span className="rounded-md bg-[#e6eef2] px-2 py-1 font-mono text-xs text-sage">{pedido.codigo}</span><h2 className="mb-2 mt-3 text-xl font-semibold text-ink">{pedido.tipoMueble}</h2><span className={pedidoBadge(pedido.estado)}>{pedidoStatusLabels[pedido.estado]}</span></div>
            <strong className="text-xl font-semibold text-sage">S/ {pedido.precioAcordado.toFixed(2)}</strong>
          </header>
          <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
            <section className="rounded-lg bg-[#f8f9fa] p-4"><h3 className="mb-2 text-[11px] font-semibold uppercase tracking-[.08em] text-muted">Cliente</h3><p className="mb-1 text-sm"><strong>{pedido.cliente.nombreRazonSocial}</strong></p><p className="mb-1 text-sm">{clientDocumentLabel(pedido.cliente.tipoDocumento)}: {pedido.cliente.numeroDocumento}</p><p className="m-0 text-sm">Teléfono: {pedido.cliente.telefono}</p></section>
            <section className="grid gap-3 rounded-lg bg-[#f8f9fa] p-4 sm:col-span-2"><h3 className="m-0 text-[11px] font-semibold uppercase tracking-[.08em] text-muted">Muebles del pedido ({pedido.muebles.length})</h3>{pedido.muebles.map((item, index) => <article className="grid gap-3 rounded-lg border border-line bg-white p-3 sm:grid-cols-[minmax(0,180px)_minmax(0,1fr)]" key={item.id}><div className="grid min-h-36 place-items-center overflow-hidden rounded-md bg-[#f8f9fa]">{item.imagenReferenciaUrl ? <img className="max-h-52 w-full object-contain" src={item.imagenReferenciaUrl} alt={`Referencia de ${item.nombre}`} /> : <span className="text-xs text-muted">Sin imagen de referencia</span>}</div><div className="grid content-start gap-2"><div className="flex flex-wrap items-start justify-between gap-2"><h3 className="m-0 text-sm font-semibold text-ink">{index + 1}. {item.nombre}</h3><strong className="text-sm text-sage">S/ {item.precioAcordado.toFixed(2)}</strong></div><p className="m-0 whitespace-pre-wrap text-sm text-ink/80">{item.especificaciones}</p></div></article>)}</section>
            <section className="rounded-lg bg-[#f8f9fa] p-4"><h3 className="mb-2 text-[11px] font-semibold uppercase tracking-[.08em] text-muted">Proveedor de elaboración</h3>{pedido.proveedor ? <><p className="mb-1 text-sm"><strong>{pedido.proveedor.nombreRazonSocial}</strong></p><p className="mb-1 text-sm">Teléfono: {pedido.proveedor.telefono}</p>{pedido.proveedor.personaContacto && <p className="m-0 text-sm">Contacto: {pedido.proveedor.personaContacto}</p>}</> : <p className="m-0 text-sm text-muted">Aún no se ha designado un proveedor.</p>}</section>
            <section className="rounded-lg bg-[#f8f9fa] p-4"><h3 className="mb-3 text-[11px] font-semibold uppercase tracking-[.08em] text-muted">Pagos</h3><div className="grid gap-2 text-sm"><div className="flex justify-between gap-2"><span>Precio total acordado</span><strong>S/ {pedido.precioAcordado.toFixed(2)}</strong></div><div className="flex justify-between gap-2"><span>Adelanto registrado (50 %)</span><strong>S/ {pedido.anticipo.toFixed(2)}</strong></div><div className="flex justify-between gap-2 border-t border-line pt-2"><span>Saldo pendiente</span><strong className="text-sage">S/ {pedido.saldoPendiente.toFixed(2)}</strong></div></div></section>
            <section className="rounded-lg bg-[#f8f9fa] p-4"><h3 className="mb-2 text-[11px] font-semibold uppercase tracking-[.08em] text-muted">Fechas y responsable</h3><p className="mb-1 text-sm">Entrega acordada: {new Intl.DateTimeFormat("es-PE", { dateStyle: "long", timeZone: "America/Lima" }).format(pedido.fechaEntrega)}</p>{pedido.fechaEntregaReal && <p className="mb-1 text-sm">Entregado: {new Intl.DateTimeFormat("es-PE", { dateStyle: "long", timeZone: "America/Lima" }).format(pedido.fechaEntregaReal)}</p>}<p className="m-0 text-sm">Registró: {`${pedido.vendedor.nombre} ${pedido.vendedor.apellidos}`.trim()}</p></section>
          </div>
        </article>

        <PedidoDetailActions pedidoId={pedido.id} estado={pedido.estado} ventaId={pedido.venta?.id ?? null} proveedorId={pedido.proveedorId} proveedores={proveedores} />

        <section className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-white p-4">
          <div><h2 className="m-0 text-base font-semibold text-ink">Recibo del adelanto</h2><p className="mb-0 mt-1 text-sm text-muted">Anticipo recibido al registrar el pedido.</p></div><AdvanceReceiptDialog order={{ codigo: pedido.codigo, creadoEn: pedido.creadoEn.toISOString(), tipoMueble: pedido.tipoMueble, muebles: pedido.muebles.map((item) => ({ nombre: item.nombre, precioAcordado: item.precioAcordado.toFixed(2) })), cliente: pedido.cliente, vendedor: `${pedido.vendedor.nombre} ${pedido.vendedor.apellidos}`.trim(), precioAcordado: pedido.precioAcordado.toFixed(2), anticipo: pedido.anticipo.toFixed(2), saldoPendiente: pedido.saldoPendiente.toFixed(2), fechaEntrega: pedido.fechaEntrega.toISOString().slice(0, 10) }} />
        </section>
      </div>
    </ModulePage>
  );
}
