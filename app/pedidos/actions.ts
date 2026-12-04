"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { generateSaleCode, generateShortInternalCode } from "@/lib/sale-code";
import { Prisma, TipoComprobante, EstadoPedido } from "@/src/generated/prisma/client";

export type PedidoFormState = { status: "idle" | "success" | "error"; message: string; pedidoId?: string; codigo?: string; anticipo?: string };
export type PedidoActionResult = { ok: boolean; message: string; ventaId?: string };

const money = (value: Prisma.Decimal) => value.toDecimalPlaces(2);

function parseReferenceImage(formData: FormData): { url: string | null; publicId: string | null } | null {
  const url = String(formData.get("imagenReferenciaUrl") ?? "").trim();
  const publicId = String(formData.get("imagenReferenciaId") ?? "").trim();
  if (!url && !publicId) return { url: null, publicId: null };
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  if (!url || !publicId || !cloudName || !publicId.startsWith("muebleria/pedidos/")) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" || parsed.hostname !== "res.cloudinary.com" || !parsed.pathname.startsWith(`/${cloudName}/image/upload/`)) return null;
  } catch { return null; }
  return { url, publicId };
}

export async function createPedidoAction(_previous: PedidoFormState, formData: FormData): Promise<PedidoFormState> {
  const session = await auth();
  if (!session?.user || !["ADMINISTRADOR", "VENDEDOR"].includes(session.user.role)) {
    return { status: "error", message: "Inicia sesión con una cuenta autorizada para registrar pedidos." };
  }

  const clienteId = String(formData.get("clienteId") ?? "").trim();
  const tipoMueble = String(formData.get("tipoMueble") ?? "").trim();
  const especificaciones = String(formData.get("especificaciones") ?? "").trim();
  const precioRaw = String(formData.get("precioAcordado") ?? "").trim();
  const fechaRaw = String(formData.get("fechaEntrega") ?? "").trim();
  if (!clienteId) return { status: "error", message: "Selecciona un cliente registrado." };
  if (tipoMueble.length < 2 || tipoMueble.length > 120) return { status: "error", message: "El tipo de mueble debe tener entre 2 y 120 caracteres." };
  if (especificaciones.length < 2 || especificaciones.length > 5000) return { status: "error", message: "Ingresa las especificaciones solicitadas (máximo 5000 caracteres)." };
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(precioRaw) || Number(precioRaw) <= 0) return { status: "error", message: "El precio acordado debe ser mayor que cero y tener hasta dos decimales." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fechaRaw) || Number.isNaN(new Date(`${fechaRaw}T00:00:00.000Z`).getTime())) {
    return { status: "error", message: "Selecciona una fecha de entrega válida." };
  }
  const clientExists = await prisma.cliente.findUnique({ where: { id: clienteId }, select: { id: true } });
  if (!clientExists) return { status: "error", message: "El cliente seleccionado ya no existe." };
  const image = parseReferenceImage(formData);
  if (!image) return { status: "error", message: "La imagen de referencia no tiene datos válidos de Cloudinary." };

  const precioAcordado = new Prisma.Decimal(precioRaw);
  const anticipo = money(precioAcordado.div(2));
  const saldoPendiente = precioAcordado.minus(anticipo);
  const fechaEntrega = new Date(`${fechaRaw}T00:00:00.000Z`);
  const codigo = generateShortInternalCode("PED");
  try {
    const pedido = await prisma.pedido.create({
      data: {
        codigo,
        clienteId,
        vendedorId: session.user.id,
        tipoMueble,
        especificaciones,
        imagenReferenciaUrl: image.url,
        imagenReferenciaId: image.publicId,
        precioAcordado,
        anticipo,
        saldoPendiente,
        fechaEntrega,
      },
      select: { id: true, codigo: true },
    });
    revalidatePath("/pedidos");
    return { status: "success", message: "Pedido registrado. Se generó el recibo del adelanto del 50 %.", pedidoId: pedido.id, codigo: pedido.codigo, anticipo: anticipo.toFixed(2) };
  } catch {
    return { status: "error", message: "No se pudo registrar el pedido. Inténtalo nuevamente." };
  }
}

export async function advancePedidoStatusAction(pedidoId: string, proveedorId?: string): Promise<PedidoActionResult> {
  const session = await auth();
  if (!session?.user || !["ADMINISTRADOR", "VENDEDOR"].includes(session.user.role)) return { ok: false, message: "No tienes permiso para actualizar pedidos." };
  const pedido = await prisma.pedido.findUnique({ where: { id: pedidoId }, select: { estado: true } });
  if (!pedido) return { ok: false, message: "No se encontró el pedido." };
  const nextState: Partial<Record<EstadoPedido, EstadoPedido>> = {
    PENDIENTE: EstadoPedido.EN_ELABORACION,
    EN_ELABORACION: EstadoPedido.LISTO_PARA_ENTREGA,
  };
  const next = nextState[pedido.estado];
  if (!next) return { ok: false, message: "El pedido ya está listo para entrega; registra la entrega para finalizarlo." };
  const data: Prisma.PedidoUncheckedUpdateManyInput = { estado: next };
  if (pedido.estado === EstadoPedido.PENDIENTE) {
    if (!proveedorId) return { ok: false, message: "Selecciona un proveedor antes de iniciar la elaboración." };
    const supplier = await prisma.proveedor.findFirst({ where: { id: proveedorId, activo: true }, select: { id: true } });
    if (!supplier) return { ok: false, message: "El proveedor seleccionado no existe o está inactivo. Elige otro proveedor." };
    data.proveedorId = supplier.id;
  }
  const changed = await prisma.pedido.updateMany({ where: { id: pedidoId, estado: pedido.estado }, data });
  if (!changed.count) return { ok: false, message: "El estado cambió. Actualiza la página e inténtalo nuevamente." };
  revalidatePath("/pedidos");
  revalidatePath(`/pedidos/${pedidoId}`);
  return { ok: true, message: `Estado actualizado: ${next === EstadoPedido.EN_ELABORACION ? "En elaboración" : "Listo para entrega"}.` };
}

export async function deliverPedidoAction(pedidoId: string, tipoRaw: string): Promise<PedidoActionResult> {
  const session = await auth();
  if (!session?.user || !["ADMINISTRADOR", "VENDEDOR"].includes(session.user.role)) return { ok: false, message: "No tienes permiso para registrar entregas." };
  if (!Object.values(TipoComprobante).includes(tipoRaw as TipoComprobante)) return { ok: false, message: "Selecciona un comprobante válido." };
  try {
    const sale = await prisma.$transaction(async (tx) => {
      const pedido = await tx.pedido.findUnique({
        where: { id: pedidoId },
        include: { cliente: { select: { id: true, tipoDocumento: true, numeroDocumento: true } } },
      });
      if (!pedido) throw new Error("No se encontró el pedido.");
      if (pedido.estado !== EstadoPedido.LISTO_PARA_ENTREGA) throw new Error("El pedido debe estar listo para entrega antes de finalizarlo.");
      if (tipoRaw === TipoComprobante.FACTURA && (pedido.cliente.tipoDocumento !== "RUC" || pedido.cliente.numeroDocumento.length !== 11)) {
        throw new Error("Para emitir una factura, el cliente debe tener RUC de 11 dígitos.");
      }

      const total = pedido.precioAcordado;
      const subtotal = money(total.div(1.18));
      const impuesto = total.minus(subtotal);
      const venta = await tx.venta.create({
        data: {
          codigo: generateSaleCode(),
          clienteId: pedido.clienteId,
          vendedorId: session.user.id,
          pedidoId: pedido.id,
          tipoComprobante: tipoRaw as TipoComprobante,
          subtotal,
          descuentoPorcentaje: new Prisma.Decimal(0),
          descuento: new Prisma.Decimal(0),
          tasaImpuesto: new Prisma.Decimal(18),
          impuesto,
          total,
          anticipoAplicado: pedido.anticipo,
          saldoCobrado: pedido.saldoPendiente,
          detalles: { create: [{
            productoId: null,
            codigoProducto: pedido.codigo,
            nombreProducto: pedido.tipoMueble,
            cantidad: 1,
            precioUnitario: total,
            subtotal,
            descuento: new Prisma.Decimal(0),
            impuesto,
            total,
          }] },
        },
        select: { id: true },
      });
      await tx.pedido.update({ where: { id: pedido.id }, data: { estado: EstadoPedido.ENTREGADO, fechaEntregaReal: new Date(), saldoPendiente: new Prisma.Decimal(0) } });
      return venta;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    revalidatePath("/pedidos");
    revalidatePath(`/pedidos/${pedidoId}`);
    revalidatePath("/ventas");
    return { ok: true, message: "Entrega registrada y saldo cancelado. Se generó el comprobante final.", ventaId: sale.id };
  } catch (error) {
    if (error instanceof Error && !(error instanceof Prisma.PrismaClientKnownRequestError)) return { ok: false, message: error.message };
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return { ok: false, message: "Este pedido ya tiene un comprobante final." };
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034") return { ok: false, message: "El pedido cambió mientras se registraba. Actualiza e inténtalo de nuevo." };
    return { ok: false, message: "No se pudo registrar la entrega." };
  }
}
