import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getReceiptCompanyInfo } from "@/lib/receipt-company";
import { buildReceiptHtml, type ReceiptData } from "@/lib/sales-receipt";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (!["ADMINISTRADOR", "VENDEDOR"].includes(session.user.role)) redirect("/inicio");
  const { id } = await params;
  const venta = await prisma.venta.findUnique({
    where: { id },
    include: {
      cliente: { select: { nombreRazonSocial: true, tipoDocumento: true, numeroDocumento: true, telefono: true } },
      vendedor: { select: { nombre: true, apellidos: true } },
      detalles: { orderBy: { nombreProducto: "asc" } },
      pedido: { select: { codigo: true } },
    },
  });
  if (!venta) return new Response("Comprobante no encontrado", { status: 404 });

  const sale: ReceiptData = {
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
  };
  return new Response(buildReceiptHtml(sale), {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Disposition": `attachment; filename="${venta.codigo}.html"`,
    },
  });
}
