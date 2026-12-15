import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { ModulePage } from "@/components/module-page";
import { PedidoDetailActions } from "@/components/pedido-detail-actions";
import { prisma } from "@/lib/prisma";
import { clientDocumentLabel } from "@/lib/client-document";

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
    <ModulePage title="Detalle del pedido" activeHref="/pedidos" subtitle="Consulta la información, el pago inicial y el avance del mueble." toolbar={<Link className="rounded-lg px-3 py-2 text-sm font-semibold text-sage hover:bg-sage/5" href="/pedidos">Volver a pedidos</Link>}>
      <div className="grid gap-4">
        <article className="overflow-hidden rounded-xl border border-stone-200 bg-ivory shadow-sm">
          <header className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-200 p-5"><div><span className="rounded-md bg-sage/10 px-2 py-1 font-mono text-xs text-sage">{pedido.codigo}</span><h2 className="mb-2 mt-3 text-xl font-semibold text-ink">{pedido.tipoMueble}</h2><span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${pedido.estado === "PENDIENTE" ? "bg-amber-100 text-amber-800" : pedido.estado === "EN_ELABORACION" ? "bg-sky-100 text-sky-800" : pedido.estado === "LISTO_PARA_ENTREGA" ? "bg-emerald-100 text-emerald-800" : "bg-stone-100 text-stone-700"}`}>{statusLabels[pedido.estado]}</span></div>
            <strong className="text-xl font-semibold text-sage">S/ {pedido.precioAcordado.toFixed(2)}</strong>
          </header>
          <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
            <section className="rounded-lg bg-stone-50 p-4"><h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">Cliente</h3><p className="mb-1 text-sm"><strong>{pedido.cliente.nombreRazonSocial}</strong></p><p className="mb-1 text-sm">{clientDocumentLabel(pedido.cliente.tipoDocumento)}: {pedido.cliente.numeroDocumento}</p><p className="m-0 text-sm">Teléfono: {pedido.cliente.telefono}</p></section>
            <section className="grid gap-3 rounded-lg bg-stone-50 p-4 sm:col-span-2"><h3 className="m-0 text-xs font-bold uppercase tracking-wider text-muted">Muebles del pedido ({pedido.muebles.length})</h3>{pedido.muebles.map((item, index) => <article className="grid gap-3 rounded-lg border border-stone-200 bg-white p-3 sm:grid-cols-[minmax(0,180px)_minmax(0,1fr)]" key={item.id}><div className="grid min-h-36 place-items-center overflow-hidden rounded-md bg-stone-50">{item.imagenReferenciaUrl ? <img className="max-h-52 w-full object-contain" src={item.imagenReferenciaUrl} alt={`Referencia de ${item.nombre}`} /> : <span className="text-xs text-muted">Sin imagen de referencia</span>}</div><div className="grid content-start gap-2"><div className="flex flex-wrap items-start justify-between gap-2"><h3 className="m-0 text-sm font-semibold text-ink">{index + 1}. {item.nombre}</h3><strong className="text-sm text-sage">S/ {item.precioAcordado.toFixed(2)}</strong></div><p className="m-0 whitespace-pre-wrap text-sm text-stone-700">{item.especificaciones}</p></div></article>)}</section>
            <section className="rounded-lg bg-stone-50 p-4"><h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">Proveedor de elaboración</h3>{pedido.proveedor ? <><p className="mb-1 text-sm"><strong>{pedido.proveedor.nombreRazonSocial}</strong></p><p className="mb-1 text-sm">Teléfono: {pedido.proveedor.telefono}</p>{pedido.proveedor.personaContacto && <p className="m-0 text-sm">Contacto: {pedido.proveedor.personaContacto}</p>}</> : <p className="m-0 text-sm text-muted">Aún no se ha designado un proveedor.</p>}</section>
            <section className="rounded-lg bg-stone-50 p-4"><h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-muted">Pagos</h3><div className="grid gap-2 text-sm"><div className="flex justify-between gap-2"><span>Precio total acordado</span><strong>S/ {pedido.precioAcordado.toFixed(2)}</strong></div><div className="flex justify-between gap-2"><span>Adelanto registrado (50 %)</span><strong>S/ {pedido.anticipo.toFixed(2)}</strong></div><div className="flex justify-between gap-2 border-t border-stone-200 pt-2"><span>Saldo pendiente</span><strong className="text-sage">S/ {pedido.saldoPendiente.toFixed(2)}</strong></div></div></section>
            <section className="rounded-lg bg-stone-50 p-4"><h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">Fechas y responsable</h3><p className="mb-1 text-sm">Entrega acordada: {new Intl.DateTimeFormat("es-PE", { dateStyle: "long", timeZone: "America/Lima" }).format(pedido.fechaEntrega)}</p>{pedido.fechaEntregaReal && <p className="mb-1 text-sm">Entregado: {new Intl.DateTimeFormat("es-PE", { dateStyle: "long", timeZone: "America/Lima" }).format(pedido.fechaEntregaReal)}</p>}<p className="m-0 text-sm">Registró: {`${pedido.vendedor.nombre} ${pedido.vendedor.apellidos}`.trim()}</p></section>
          </div>
        </article>

        <PedidoDetailActions pedidoId={pedido.id} estado={pedido.estado} ventaId={pedido.venta?.id ?? null} proveedorId={pedido.proveedorId} proveedores={proveedores} />

        <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200 bg-ivory p-4">
          <div><h2 className="m-0 text-base font-semibold text-ink">Recibo del adelanto</h2><p className="mb-0 mt-1 text-sm text-muted">Anticipo recibido al registrar el pedido.</p></div><Link className="rounded-lg border border-sage/30 px-3 py-2 text-sm font-semibold text-sage hover:bg-sage/5" href={`/pedidos/${pedido.id}/adelanto`}>Ver, imprimir o descargar recibo</Link>
        </section>
      </div>
    </ModulePage>
  );
}
