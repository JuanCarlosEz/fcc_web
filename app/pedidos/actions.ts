"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { generateSaleCode, generateShortInternalCode } from "@/lib/sale-code";
import { Prisma, TipoComprobante, EstadoPedido } from "@/src/generated/prisma/client";
import type { PedidoSupplier, PedidoViewData } from "@/components/pedido-view-dialog";

export type PedidoFormState = { status: "idle" | "success" | "error"; message: string; pedidoId?: string; codigo?: string; anticipo?: string };
export type PedidoActionResult = { ok: boolean; message: string; ventaId?: string };

export async function getPedidoDetailForDialog(pedidoId: string): Promise<{ ok: true; order: PedidoViewData; proveedores: PedidoSupplier[] } | { ok: false; message: string }> {
  const session = await auth();
  if (!session?.user || !["ADMINISTRADOR", "VENDEDOR"].includes(session.user.role)) return { ok: false, message: "No tienes permiso para consultar este pedido." };
  const [pedido, proveedores] = await Promise.all([
    prisma.pedido.findUnique({
      where: { id: pedidoId },
      select: {
        id: true, codigo: true, creadoEn: true, tipoMueble: true, especificaciones: true, imagenReferenciaUrl: true,
        estado: true, precioAcordado: true, anticipo: true, saldoPendiente: true, fechaEntrega: true, fechaEntregaReal: true, proveedorId: true,
        muebles: { select: { id: true, nombre: true, especificaciones: true, imagenReferenciaUrl: true, precioAcordado: true } },
        cliente: { select: { nombreRazonSocial: true, tipoDocumento: true, numeroDocumento: true, telefono: true } },
        vendedor: { select: { nombre: true, apellidos: true } },
        proveedor: { select: { id: true, nombreRazonSocial: true, telefono: true, personaContacto: true } },
        venta: { select: { id: true } },
      },
    }),
    prisma.proveedor.findMany({ where: { activo: true }, select: { id: true, nombreRazonSocial: true }, orderBy: { nombreRazonSocial: "asc" } }),
  ]);
  if (!pedido) return { ok: false, message: "No se encontró el pedido generado." };
  return {
    ok: true,
    order: {
      id: pedido.id,
      codigo: pedido.codigo,
      creadoEn: pedido.creadoEn.toISOString(),
      tipoMueble: pedido.tipoMueble,
      especificaciones: pedido.especificaciones,
      imagenReferenciaUrl: pedido.imagenReferenciaUrl,
      muebles: pedido.muebles.map((item) => ({ ...item, precioAcordado: item.precioAcordado.toFixed(2) })),
      estado: pedido.estado,
      precioAcordado: pedido.precioAcordado.toFixed(2),
      anticipo: pedido.anticipo.toFixed(2),
      saldoPendiente: pedido.saldoPendiente.toFixed(2),
      fechaEntrega: pedido.fechaEntrega.toISOString().slice(0, 10),
      fechaEntregaReal: pedido.fechaEntregaReal?.toISOString() ?? null,
      proveedorId: pedido.proveedorId,
      cliente: pedido.cliente,
      vendedor: `${pedido.vendedor.nombre} ${pedido.vendedor.apellidos}`.trim(),
      proveedor: pedido.proveedor,
      ventaId: pedido.venta?.id ?? null,
    },
    proveedores,
  };
}

const money = (value: Prisma.Decimal) => value.toDecimalPlaces(2);

type PedidoFurnitureInput = { nombre: string; especificaciones: string; precio: Prisma.Decimal; imagenUrl: string | null; imagenId: string | null };

function parseFurniture(formData: FormData): { data?: PedidoFurnitureInput[]; error?: string } {
  let raw: unknown;
  try { raw = JSON.parse(String(formData.get("muebles") ?? "[]")); }
  catch { return { error: "La lista de muebles no tiene un formato válido." }; }
  if (!Array.isArray(raw) || raw.length < 1 || raw.length > 20) return { error: "El pedido debe incluir entre 1 y 20 muebles." };
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const data: PedidoFurnitureInput[] = [];
  for (const [index, value] of raw.entries()) {
    if (!value || typeof value !== "object") return { error: `Revisa los datos del mueble ${index + 1}.` };
    const item = value as Record<string, unknown>;
    const nombre = String(item.nombre ?? "").trim();
    const especificaciones = String(item.especificaciones ?? "").trim();
    const precioRaw = String(item.precio ?? "").trim();
    const imagenUrl = String(item.imagenUrl ?? "").trim();
    const imagenId = String(item.imagenId ?? "").trim();
    if (nombre.length < 2 || nombre.length > 120) return { error: `El nombre del mueble ${index + 1} debe tener entre 2 y 120 caracteres.` };
    if (especificaciones.length < 2 || especificaciones.length > 5000) return { error: `Las especificaciones del mueble ${index + 1} deben tener entre 2 y 5000 caracteres.` };
    if (!/^\d{1,10}(\.\d{1,2})?$/.test(precioRaw) || Number(precioRaw) <= 0) return { error: `El precio del mueble ${index + 1} debe ser mayor que cero y tener hasta dos decimales.` };
    if (Boolean(imagenUrl) !== Boolean(imagenId)) return { error: `La imagen del mueble ${index + 1} está incompleta.` };
    if (imagenUrl) {
      if (!cloudName || !imagenId.startsWith("muebleria/pedidos/")) return { error: `La imagen del mueble ${index + 1} no tiene datos válidos de Cloudinary.` };
      try {
        const parsed = new URL(imagenUrl);
        if (parsed.protocol !== "https:" || parsed.hostname !== "res.cloudinary.com" || !parsed.pathname.startsWith(`/${cloudName}/image/upload/`)) return { error: `La imagen del mueble ${index + 1} no pertenece a Cloudinary.` };
      } catch { return { error: `La URL de imagen del mueble ${index + 1} no es válida.` }; }
    }
    data.push({ nombre, especificaciones, precio: new Prisma.Decimal(precioRaw), imagenUrl: imagenUrl || null, imagenId: imagenId || null });
  }
  return { data };
}

export async function createPedidoAction(_previous: PedidoFormState, formData: FormData): Promise<PedidoFormState> {
  const session = await auth();
  if (!session?.user || !["ADMINISTRADOR", "VENDEDOR"].includes(session.user.role)) {
    return { status: "error", message: "Inicia sesión con una cuenta autorizada para registrar pedidos." };
  }

  const clienteId = String(formData.get("clienteId") ?? "").trim();
  const fechaRaw = String(formData.get("fechaEntrega") ?? "").trim();
  if (!clienteId) return { status: "error", message: "Selecciona un cliente registrado." };
  const furniture = parseFurniture(formData);
  if (!furniture.data) return { status: "error", message: furniture.error ?? "Revisa los muebles ingresados." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fechaRaw) || Number.isNaN(new Date(`${fechaRaw}T00:00:00.000Z`).getTime()) || new Date(`${fechaRaw}T00:00:00.000Z`).toISOString().slice(0, 10) !== fechaRaw) {
    return { status: "error", message: "Selecciona una fecha de entrega válida." };
  }
  const clientExists = await prisma.cliente.findUnique({ where: { id: clienteId }, select: { id: true } });
  if (!clientExists) return { status: "error", message: "El cliente seleccionado ya no existe." };
  const precioAcordado = furniture.data.reduce((sum, item) => sum.plus(item.precio), new Prisma.Decimal(0));
  if (precioAcordado.greaterThan("9999999999.99")) return { status: "error", message: "El total de los muebles no puede superar S/ 9,999,999,999.99." };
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
        tipoMueble: furniture.data.length === 1 ? furniture.data[0].nombre : furniture.data.length === 2 ? `${furniture.data[0].nombre} y ${furniture.data[1].nombre}`.slice(0, 120) : `${furniture.data[0].nombre} y ${furniture.data.length - 1} muebles más`.slice(0, 120),
        especificaciones: furniture.data[0].especificaciones,
        imagenReferenciaUrl: furniture.data[0].imagenUrl,
        imagenReferenciaId: furniture.data[0].imagenId,
        precioAcordado,
        anticipo,
        saldoPendiente,
        fechaEntrega,
        muebles: { create: furniture.data.map((item) => ({ nombre: item.nombre, especificaciones: item.especificaciones, imagenReferenciaUrl: item.imagenUrl, imagenReferenciaId: item.imagenId, precioAcordado: item.precio })) },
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
        include: { cliente: { select: { id: true, tipoDocumento: true, numeroDocumento: true } }, muebles: { select: { nombre: true, precioAcordado: true } } },
      });
      if (!pedido) throw new Error("No se encontró el pedido.");
      if (pedido.estado !== EstadoPedido.LISTO_PARA_ENTREGA) throw new Error("El pedido debe estar listo para entrega antes de finalizarlo.");
      if (tipoRaw === TipoComprobante.FACTURA && (pedido.cliente.tipoDocumento !== "RUC" || pedido.cliente.numeroDocumento.length !== 11)) {
        throw new Error("Para emitir una factura, el cliente debe tener RUC de 11 dígitos.");
      }

      const total = pedido.precioAcordado;
      const furnitureLines = pedido.muebles.length ? pedido.muebles : [{ nombre: pedido.tipoMueble, precioAcordado: total }];
      const lineDetails = furnitureLines.map((item, index) => {
        const lineSubtotal = money(item.precioAcordado.div(1.18));
        return { productoId: null, codigoProducto: `${pedido.codigo}-${index + 1}`, nombreProducto: item.nombre, cantidad: 1, precioUnitario: item.precioAcordado, subtotal: lineSubtotal, descuento: new Prisma.Decimal(0), impuesto: item.precioAcordado.minus(lineSubtotal), total: item.precioAcordado };
      });
      const subtotal = lineDetails.reduce((sum, item) => sum.plus(item.subtotal), new Prisma.Decimal(0));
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
          detalles: { create: lineDetails },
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
