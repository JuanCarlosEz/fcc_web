import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { AdvanceReceiptActions } from "@/components/advance-receipt-actions";
import { ModulePage } from "@/components/module-page";
import { prisma } from "@/lib/prisma";
import { clientDocumentLabel } from "@/lib/client-document";
import { firstNameOnly } from "@/lib/person-name";
import type { AdvanceReceiptData } from "@/lib/pedido-receipt";

export const instant = false;

export default async function AdvanceReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (!["ADMINISTRADOR", "VENDEDOR"].includes(session.user.role)) redirect("/inicio");
  const { id } = await params;
  const pedido = await prisma.pedido.findUnique({
    where: { id },
    include: {
      cliente: { select: { nombreRazonSocial: true, tipoDocumento: true, numeroDocumento: true, telefono: true } },
      vendedor: { select: { nombre: true, apellidos: true } },
      muebles: { select: { nombre: true, precioAcordado: true }, orderBy: { id: "asc" } },
    },
  });
  if (!pedido) notFound();
  const data: AdvanceReceiptData = {
    codigo: pedido.codigo,
    creadoEn: pedido.creadoEn.toISOString(),
    tipoMueble: pedido.tipoMueble,
    muebles: pedido.muebles.map((item) => ({ nombre: item.nombre, precioAcordado: item.precioAcordado.toFixed(2) })),
    cliente: pedido.cliente,
    vendedor: `${pedido.vendedor.nombre} ${pedido.vendedor.apellidos}`.trim(),
    precioAcordado: pedido.precioAcordado.toFixed(2),
    anticipo: pedido.anticipo.toFixed(2),
    saldoPendiente: pedido.precioAcordado.minus(pedido.anticipo).toFixed(2),
    fechaEntrega: pedido.fechaEntrega.toISOString().slice(0, 10),
  };

  return (
    <ModulePage title="Recibo de adelanto" activeHref="/pedidos" subtitle={`Recibo ${pedido.codigo}-ANT · pago inicial del pedido.`} toolbar={<Link className="rounded-lg px-3 py-2 text-sm font-semibold text-sage hover:bg-sage/5" href={`/pedidos/${pedido.id}`}>Volver al pedido</Link>}>
      <div className="grid gap-4">
        <AdvanceReceiptActions order={data} />
        <article className="mx-auto w-full max-w-4xl rounded-lg border border-stone-300 bg-white p-5 text-stone-900 sm:p-8 print:max-w-none print:border-0 print:p-0">
          <header className="flex flex-wrap justify-between gap-4 border-b-2 border-sage pb-4">
            <div><span className="font-serif text-xl font-bold text-sage">Mueblería</span><p className="mb-0 mt-2 text-sm">Recibo de adelanto · 50 %</p></div>
            <div className="grid content-start gap-1 text-right font-mono"><strong>{data.codigo}-ANT</strong><span className="font-sans text-xs text-muted">{new Intl.DateTimeFormat("es-PE", { dateStyle: "long", timeStyle: "short", timeZone: "America/Lima" }).format(new Date(data.creadoEn))}</span></div>
          </header>
          <section className="mt-6"><h2 className="mb-3 text-sm font-semibold text-ink">Cliente y pedido</h2><div className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2"><p className="m-0"><strong>{data.cliente.nombreRazonSocial}</strong></p><p className="m-0">{clientDocumentLabel(data.cliente.tipoDocumento)}: {data.cliente.numeroDocumento}</p><p className="m-0">Teléfono: {data.cliente.telefono}</p><p className="m-0">Atendió: {firstNameOnly(data.vendedor)}</p><p className="m-0">Entrega acordada: {new Intl.DateTimeFormat("es-PE", { dateStyle: "long", timeZone: "America/Lima" }).format(new Date(`${data.fechaEntrega}T12:00:00`))}</p></div><h3 className="mb-2 mt-4 text-sm font-semibold">Muebles</h3><ul className="m-0 grid gap-1 pl-5 text-sm">{(data.muebles.length ? data.muebles : [{ nombre: data.tipoMueble, precioAcordado: data.precioAcordado }]).map((item, index) => <li key={`${index}-${item.nombre}`}>{item.nombre} — S/ {item.precioAcordado}</li>)}</ul></section>
          <dl className="ml-auto mt-6 grid w-full max-w-sm gap-2 text-sm"><div className="flex justify-between gap-3"><dt>Precio total acordado</dt><dd className="m-0 font-semibold">S/ {data.precioAcordado}</dd></div><div className="flex justify-between gap-3 border-t border-stone-200 pt-3 font-semibold text-sage"><dt>Adelanto recibido (50 %)</dt><dd className="m-0">S/ {data.anticipo}</dd></div><div className="flex justify-between gap-3"><dt>Saldo pendiente al entregar</dt><dd className="m-0 font-semibold">S/ {data.saldoPendiente}</dd></div></dl>
          <footer className="mt-8 border-t border-stone-200 pt-4 text-center text-xs text-muted">Conserve este recibo para la entrega del pedido.</footer>
        </article>
      </div>
    </ModulePage>
  );
}
