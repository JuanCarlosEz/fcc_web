"use client";

import { ActionDialog } from "@/components/action-dialog";
import { buildAdvanceReceiptHtml, type AdvanceReceiptData } from "@/lib/pedido-receipt";
import { firstNameOnly } from "@/lib/person-name";

const button = "inline-flex min-h-10 items-center justify-center rounded-lg px-4 text-[13px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2";

export function AdvanceReceiptDialog({ order }: { order: AdvanceReceiptData }) {
  function download() {
    const file = new Blob([buildAdvanceReceiptHtml(order)], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${order.codigo}-recibo-adelanto.html`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const created = new Intl.DateTimeFormat("es-PE", { dateStyle: "long", timeStyle: "short", timeZone: "America/Lima" }).format(new Date(order.creadoEn));
  const delivery = new Intl.DateTimeFormat("es-PE", { dateStyle: "long", timeZone: "America/Lima" }).format(new Date(`${order.fechaEntrega}T12:00:00`));
  const furniture = order.muebles.length ? order.muebles : [{ nombre: order.tipoMueble, precioAcordado: order.precioAcordado }];

  return (
    <ActionDialog
      eyebrow="Pedido"
      title="Recibo de adelanto"
      description={`${order.codigo}-ANT · Anticipo recibido al registrar el pedido`}
      size="receipt"
      trigger="Ver recibo de adelanto"
      triggerClass={`${button} border border-line bg-white text-sage hover:bg-[#f3f4f6]`}
    >
      {({ close }) => (
        <div className="grid gap-4">
          <article className="mx-auto w-full max-w-3xl rounded-lg border border-line bg-white p-4 text-ink sm:p-7">
            <header className="flex flex-wrap justify-between gap-4 border-b-2 border-sage pb-4">
              <div><span className="text-xl font-bold tracking-tight text-sage">Mueblería</span><p className="mb-0 mt-2 text-sm">Recibo de adelanto · 50 %</p></div>
              <div className="grid content-start gap-1 text-right font-mono"><strong>{order.codigo}-ANT</strong><span className="font-sans text-xs text-muted">{created}</span></div>
            </header>
            <section className="mt-5">
              <h3 className="mb-2 text-sm font-semibold">Cliente y pedido</h3>
              <div className="grid gap-2 text-sm sm:grid-cols-2">
                <p className="m-0"><strong>{order.cliente.nombreRazonSocial}</strong></p>
                <p className="m-0">{order.cliente.tipoDocumento}: {order.cliente.numeroDocumento}</p>
                <p className="m-0">Teléfono: {order.cliente.telefono}</p>
                <p className="m-0">Atendió: {firstNameOnly(order.vendedor)}</p>
                <p className="m-0 sm:col-span-2">Entrega acordada: {delivery}</p>
              </div>
              <h3 className="mb-2 mt-4 text-sm font-semibold">Muebles</h3>
              <ul className="m-0 grid gap-1 pl-5 text-sm">{furniture.map((item, index) => <li key={`${index}-${item.nombre}`}>{item.nombre} — S/ {item.precioAcordado}</li>)}</ul>
            </section>
            <dl className="ml-auto mt-5 grid w-full max-w-sm gap-2 text-sm">
              <div className="flex justify-between gap-3"><dt>Precio total acordado</dt><dd className="m-0 font-semibold">S/ {order.precioAcordado}</dd></div>
              <div className="flex justify-between gap-3 border-t border-line pt-3 font-semibold text-sage"><dt>Adelanto recibido (50 %)</dt><dd className="m-0">S/ {order.anticipo}</dd></div>
              <div className="flex justify-between gap-3"><dt>Saldo pendiente al entregar</dt><dd className="m-0 font-semibold">S/ {order.saldoPendiente}</dd></div>
            </dl>
            <footer className="mt-6 border-t border-line pt-4 text-center text-xs text-muted">Conserve este recibo para la entrega del pedido.</footer>
          </article>
          <footer className="flex flex-wrap justify-end gap-2 border-t border-line pt-3">
            <button className={`${button} border border-line bg-white text-ink hover:bg-[#f3f4f6]`} type="button" onClick={close}>Cancelar</button>
            <button className={`${button} bg-sage text-white hover:bg-sage-dark`} type="button" onClick={download}>Descargar recibo de adelanto</button>
          </footer>
        </div>
      )}
    </ActionDialog>
  );
}
