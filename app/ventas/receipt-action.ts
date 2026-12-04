"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getReceiptCompanyInfo } from "@/lib/receipt-company";
import type { ReceiptData } from "@/lib/sales-receipt";

export type SaleReceiptResult = { ok: true; sale: ReceiptData } | { ok: false; message: string };

export async function getSaleReceiptAction(id: string): Promise<SaleReceiptResult> {
  const session = await auth();
  if (!session?.user || !["ADMINISTRADOR", "VENDEDOR"].includes(session.user.role)) {
    return { ok: false, message: "Inicia sesión con una cuenta autorizada para consultar comprobantes." };
  }
  if (typeof id !== "string" || !id) return { ok: false, message: "No se encontró la venta." };

  const venta = await prisma.venta.findUnique({
    where: { id },
    include: {
      cliente: { select: { nombreRazonSocial: true, tipoDocumento: true, numeroDocumento: true, telefono: true } },
      vendedor: { select: { nombre: true, apellidos: true } },
      detalles: { orderBy: { nombreProducto: "asc" } },
      pedido: { select: { codigo: true } },
    },
  });
  if (!venta) return { ok: false, message: "No se encontró el comprobante de esta venta." };

  return {
    ok: true,
    sale: {
      codigo: venta.codigo,
      tipoComprobante: venta.tipoComprobante,
      creadoEn: venta.creadoEn.toISOString(),
      empresa: getReceiptCompanyInfo(),
      cliente: venta.cliente,
      vendedor: `${venta.vendedor.nombre} ${venta.vendedor.apellidos}`.trim(),
      subtotal: venta.subtotal.toFixed(2),
      descuentoPorcentaje: venta.descuentoPorcentaje.toFixed(2),
      descuento: venta.descuento.toFixed(2),
      tasaImpuesto: venta.tasaImpuesto.toFixed(2),
      impuesto: venta.impuesto.toFixed(2),
      total: venta.total.toFixed(2),
      anticipoAplicado: venta.anticipoAplicado.toFixed(2),
      saldoCobrado: venta.saldoCobrado.toFixed(2),
      pedidoCodigo: venta.pedido?.codigo ?? null,
      detalles: venta.detalles.map((line) => ({
        codigoProducto: line.codigoProducto,
        nombreProducto: line.nombreProducto,
        colorNombre: line.colorNombre,
        cantidad: line.cantidad,
        precioUnitario: line.precioUnitario.toFixed(2),
        subtotal: line.subtotal.toFixed(2),
        descuento: line.descuento.toFixed(2),
        impuesto: line.impuesto.toFixed(2),
        total: line.total.toFixed(2),
      })),
    },
  };
}
