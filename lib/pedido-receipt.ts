import { firstNameOnly } from "@/lib/person-name";

export type AdvanceReceiptData = {
  codigo: string;
  creadoEn: string;
  tipoMueble: string;
  muebles: { nombre: string; precioAcordado: string }[];
  cliente: { nombreRazonSocial: string; tipoDocumento: string; numeroDocumento: string; telefono: string };
  vendedor: string;
  precioAcordado: string;
  anticipo: string;
  saldoPendiente: string;
  fechaEntrega: string;
};

export function buildAdvanceReceiptHtml(order: AdvanceReceiptData) {
  const escape = (value: string) => value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character] ?? character);
  const created = new Intl.DateTimeFormat("es-PE", { dateStyle: "long", timeStyle: "short", timeZone: "America/Lima" }).format(new Date(order.creadoEn));
  const delivery = new Intl.DateTimeFormat("es-PE", { dateStyle: "long", timeZone: "America/Lima" }).format(new Date(`${order.fechaEntrega}T12:00:00`));
  const furniture = order.muebles.length ? order.muebles.map((item) => `<li>${escape(item.nombre)} · S/ ${escape(item.precioAcordado)}</li>`).join("") : `<li>${escape(order.tipoMueble)} · S/ ${escape(order.precioAcordado)}</li>`;
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Recibo de adelanto ${escape(order.codigo)}</title><style>*{box-sizing:border-box}body{margin:0;padding:28px;background:#f4f4ef;color:#202721;font:14px Arial,Helvetica,sans-serif}.sheet{max-width:720px;margin:0 auto;padding:38px;background:#fff;border:1px solid #e3e5df}.top{display:flex;justify-content:space-between;gap:20px;padding-bottom:18px;border-bottom:2px solid #314c3d}.brand{color:#314c3d;font-size:22px;font-weight:bold}.code{text-align:right;font-family:monospace;font-weight:bold}.muted{color:#707970;font-size:12px}.section{margin-top:24px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}.grid p{margin:0}.items{margin:16px 0;padding:14px;border-radius:8px;background:#fafaf7}.items ul{margin:8px 0 0;padding-left:20px}.items li{padding:3px 0}.payment{margin-top:24px;padding:18px;border-radius:8px;background:#f3f6f0}.payment div{display:flex;justify-content:space-between;gap:10px;padding:6px 0}.paid{margin-top:8px;padding-top:12px!important;border-top:1px solid #dce3d8;color:#314c3d;font-size:18px;font-weight:bold}.footer{margin-top:28px;padding-top:14px;border-top:1px solid #e7e9e4;color:#707970;font-size:11px;text-align:center}@media(max-width:560px){body{padding:0}.sheet{padding:20px;border:0}.top{flex-direction:column}.code{text-align:left}.grid{grid-template-columns:1fr}}@media print{body{padding:0;background:#fff}.sheet{max-width:none;padding:0;border:0}}</style></head><body><main class="sheet"><header class="top"><div><div class="brand">Mueblería</div><p>Recibo de adelanto · 50 %</p></div><div class="code">${escape(order.codigo)}-ANT<p class="muted">${escape(created)}</p></div></header><section class="section"><h2>Cliente y pedido</h2><div class="grid"><p><strong>${escape(order.cliente.nombreRazonSocial)}</strong></p><p>${escape(order.cliente.tipoDocumento)}: ${escape(order.cliente.numeroDocumento)}</p><p>Teléfono: ${escape(order.cliente.telefono)}</p><p>Muebles: ${order.muebles.length || 1}</p><p>Atendió: ${escape(firstNameOnly(order.vendedor))}</p><p>Fecha acordada de entrega: ${escape(delivery)}</p></div><div class="items"><strong>Detalle de muebles</strong><ul>${furniture}</ul></div></section><section class="payment"><div><span>Precio total acordado</span><strong>S/ ${escape(order.precioAcordado)}</strong></div><div class="paid"><span>Adelanto recibido (50 %)</span><strong>S/ ${escape(order.anticipo)}</strong></div><div><span>Saldo pendiente al entregar</span><strong>S/ ${escape(order.saldoPendiente)}</strong></div></section><footer class="footer">Conserve este recibo para la entrega del pedido.</footer></main></body></html>`;
}

