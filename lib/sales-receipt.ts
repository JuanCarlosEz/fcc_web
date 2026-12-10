import type { ReceiptCompanyInfo } from "@/lib/receipt-company";
import { firstNameOnly } from "@/lib/person-name";

export type ReceiptData = {
  codigo: string;
  tipoComprobante: string;
  creadoEn: string;
  empresa: ReceiptCompanyInfo;
  cliente: { nombreRazonSocial: string; tipoDocumento: string; numeroDocumento: string; telefono: string };
  vendedor: string;
  subtotal: string;
  descuentoPorcentaje: string;
  descuento: string;
  tasaImpuesto: string;
  impuesto: string;
  total: string;
  anticipoAplicado: string;
  saldoCobrado: string;
  pedidoCodigo: string | null;
  detalles: {
    codigoProducto: string;
    nombreProducto: string;
    colorNombre: string | null;
    cantidad: number;
    precioUnitario: string;
    subtotal: string;
    descuento: string;
    impuesto: string;
    total: string;
  }[];
};

export const receiptTypeLabels: Record<string, string> = {
  NOTA_VENTA: "Nota de venta",
  BOLETA: "Boleta de venta",
  FACTURA: "Factura",
};

const money = (value: number) => value.toFixed(2);

export function receiptLineUnitValue(line: ReceiptData["detalles"][number]) {
  return money(Number(line.subtotal) / Math.max(1, line.cantidad));
}

function apocopateOne(value: string) {
  return value.replace(/veintiuno$/, "veintiún").replace(/ y uno$/, " y un").replace(/uno$/, "un");
}

function threeDigitWords(value: number): string {
  const units = ["", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve"];
  const teens = ["diez", "once", "doce", "trece", "catorce", "quince", "dieciséis", "diecisiete", "dieciocho", "diecinueve", "veinte"];
  const twenties = ["veinte", "veintiuno", "veintidós", "veintitrés", "veinticuatro", "veinticinco", "veintiséis", "veintisiete", "veintiocho", "veintinueve"];
  const tens = ["", "", "", "treinta", "cuarenta", "cincuenta", "sesenta", "setenta", "ochenta", "noventa"];
  const hundreds = ["", "ciento", "doscientos", "trescientos", "cuatrocientos", "quinientos", "seiscientos", "setecientos", "ochocientos", "novecientos"];
  if (value === 0) return "cero";
  if (value === 100) return "cien";
  const h = Math.floor(value / 100);
  const rest = value % 100;
  let result = hundreds[h];
  if (rest > 0) result += `${result ? " " : ""}${rest <= 20 ? teens[rest - 10] : rest < 30 ? twenties[rest - 20] : `${tens[Math.floor(rest / 10)]}${rest % 10 ? ` y ${units[rest % 10]}` : ""}`}`;
  return result;
}

function integerWords(value: number): string {
  if (!Number.isSafeInteger(value) || value < 0 || value > 999_999_999_999) return String(value);
  if (value < 1000) return threeDigitWords(value);
  const groups: [number, string, string][] = [
    [1_000_000_000, "mil millones", "mil millones"],
    [1_000_000, "un millón", "millones"],
    [1000, "mil", "mil"],
  ];
  let remainder = value;
  const words: string[] = [];
  for (const [size, singular, plural] of groups) {
    const group = Math.floor(remainder / size);
    if (group) {
      words.push(group === 1 ? singular : `${apocopateOne(integerWords(group))} ${plural}`);
      remainder %= size;
    }
  }
  if (remainder) words.push(threeDigitWords(remainder));
  return words.join(" ");
}

export function amountInWords(amount: string) {
  const centsValue = Math.round((Number(amount) + Number.EPSILON) * 100);
  if (!Number.isSafeInteger(centsValue) || centsValue < 0) return "";
  const whole = Math.floor(centsValue / 100);
  const cents = String(centsValue % 100).padStart(2, "0");
  const currency = whole === 1 ? "SOL" : "SOLES";
  return `SON: ${apocopateOne(integerWords(whole)).toLocaleUpperCase("es-PE")} Y ${cents}/100 ${currency}`;
}

export function buildReceiptHtml(sale: ReceiptData) {
  const escape = (value: string) => value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character] ?? character);
  const date = new Intl.DateTimeFormat("es-PE", { dateStyle: "short", timeZone: "America/Lima" }).format(new Date(sale.creadoEn));
  const lines = sale.detalles.map((line) => `<tr><td class="number">${line.cantidad}</td><td>UNIDAD</td><td>${escape(line.codigoProducto)}</td><td>${escape(line.nombreProducto)}${line.colorNombre ? `<br><small>Color: ${escape(line.colorNombre)}</small>` : ""}</td><td class="number">S/ ${receiptLineUnitValue(line)}</td><td class="number">S/ ${escape(line.total)}</td></tr>`).join("");
  const grossSubtotal = money(Number(sale.subtotal) + Number(sale.descuento));
  const customerDocumentLabel = sale.tipoComprobante === "FACTURA" ? "RUC" : sale.cliente.tipoDocumento;
  const orderPayments = Number(sale.anticipoAplicado) > 0
    ? `<div><span>Adelanto previamente pagado${sale.pedidoCodigo ? ` (${escape(sale.pedidoCodigo)}-ANT)` : ""}</span><strong>S/ ${escape(sale.anticipoAplicado)}</strong></div><div><span>Saldo cancelado al entregar</span><strong>S/ ${escape(sale.saldoCobrado)}</strong></div>`
    : "";
  const companyDetails = [sale.empresa.direccion, sale.empresa.ubicacion].filter(Boolean).map(escape).map((value) => `<p>${value}</p>`).join("");
  const issuerRuc = sale.empresa.ruc ? `<span>RUC: ${escape(sale.empresa.ruc)}</span>` : "";

  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(receiptTypeLabels[sale.tipoComprobante] ?? sale.tipoComprobante)} ${escape(sale.codigo)}</title><style>
    *{box-sizing:border-box} @page{size:A4;margin:13mm} body{margin:0;padding:28px;background:#f4f4ef;color:#202020;font:12px Arial,Helvetica,sans-serif}.sheet{max-width:820px;min-height:1050px;margin:0 auto;padding:36px;background:#fff;border:1px solid #d7d7d7}.header{display:grid;grid-template-columns:1fr 285px;gap:18px;align-items:start;padding-bottom:14px;border-bottom:2px solid #222}.company-name{margin:0 0 16px;font-size:17px;font-weight:500;text-transform:uppercase}.company-details p{margin:5px 0}.tax-box{padding:12px;border:1px solid #777;text-align:center}.tax-box h1{margin:0 0 10px;font-size:19px}.tax-box strong,.tax-box span{display:block;margin-top:7px;font-size:14px}.tax-box small{display:block;margin-top:8px;color:#666;font-size:9px}.meta{display:grid;grid-template-columns:150px 1fr;gap:9px 12px;margin-top:16px}.meta dt{font-weight:400}.meta dd{margin:0;overflow-wrap:anywhere}.currency{margin:19px 0 12px}.table{width:100%;border-collapse:collapse;font-size:10px}.table th,.table td{padding:9px 6px;border-bottom:1px solid #bbb;text-align:left;vertical-align:top}.table th{background:#222;color:#fff;font-size:10px}.table .number{text-align:right;white-space:nowrap}.table td small{color:#555}.summary{display:grid;grid-template-columns:minmax(200px,1fr) 310px;gap:18px;align-items:end;margin-top:24px}.amount-words{margin:0 0 4px;text-transform:uppercase}.totals{border:1px solid #777;padding:9px 12px}.totals div{display:flex;justify-content:space-between;gap:12px;padding:5px 2px}.totals .grand{margin-top:4px;padding:9px 2px 2px;border-top:1px solid #555;font-size:15px;font-weight:bold}.payments{margin:12px 0 0 auto;width:min(100%,310px)}.payments div{display:flex;justify-content:space-between;gap:12px;padding:5px}.footer{margin-top:32px;padding-top:12px;border-top:1px solid #777;text-align:center;font-size:10px;line-height:1.5}.disclaimer{display:block;margin-top:5px;color:#555;font-size:9px}@media(max-width:650px){body{padding:0}.sheet{min-height:0;padding:20px;border:0}.header{grid-template-columns:1fr}.company-name{margin-bottom:10px}.meta{grid-template-columns:120px 1fr}.summary{grid-template-columns:1fr}.totals,.payments{width:100%}.table{font-size:9px}.table th,.table td{padding:7px 4px}}@media print{body{padding:0;background:#fff}.sheet{min-height:0;max-width:none;padding:0;border:0}}
  </style></head><body><main class="sheet"><header class="header"><div class="company-details"><p class="company-name">${escape(sale.empresa.nombre)}</p>${companyDetails}</div><div class="tax-box"><h1>${escape(receiptTypeLabels[sale.tipoComprobante] ?? sale.tipoComprobante).toLocaleUpperCase("es-PE")}</h1>${issuerRuc}<strong>${escape(sale.codigo)}</strong><small>Código interno de venta. No es serie ni correlativo SUNAT.</small></div></header>
  <dl class="meta"><dt>Fecha de emisión</dt><dd>${escape(date)}</dd><dt>Señor(es)</dt><dd>${escape(sale.cliente.nombreRazonSocial)}</dd><dt>${customerDocumentLabel}</dt><dd>${escape(sale.cliente.numeroDocumento)}</dd>${sale.tipoComprobante === "FACTURA" ? `<dt>Contacto</dt><dd>${escape(sale.cliente.telefono)}</dd>` : ""}<dt>Atendido por</dt><dd>${escape(firstNameOnly(sale.vendedor))}</dd></dl><p class="currency"><strong>Tipo de moneda:</strong> SOLES</p>
  <table class="table"><thead><tr><th>Cantidad</th><th>Unidad medida</th><th>Código</th><th>Descripción</th><th class="number">Valor unitario</th><th class="number">Importe</th></tr></thead><tbody>${lines}</tbody></table>
  <div class="summary"><p class="amount-words">${escape(amountInWords(sale.total))}</p><section class="totals"><div><span>Sub total ventas</span><strong>S/ ${grossSubtotal}</strong></div><div><span>Descuentos</span><strong>S/ ${escape(sale.descuento)}</strong></div><div><span>Valor de venta</span><strong>S/ ${escape(sale.subtotal)}</strong></div><div><span>IGV (${escape(sale.tasaImpuesto)}%)</span><strong>S/ ${escape(sale.impuesto)}</strong></div><div class="grand"><span>Importe total</span><strong>S/ ${escape(sale.total)}</strong></div></section></div>${orderPayments ? `<section class="payments">${orderPayments}</section>` : ""}
  <footer class="footer">Gracias por su compra.<span class="disclaimer">Representación imprimible del registro interno del sistema; no acredita emisión ni validación electrónica ante SUNAT.</span></footer></main></body></html>`;
}
