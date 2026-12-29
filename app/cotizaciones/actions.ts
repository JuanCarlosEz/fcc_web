"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { generateSaleCode, generateShortInternalCode } from "@/lib/sale-code";
import { EstadoCotizacion, EstadoPedido, Prisma, TipoComprobante, TipoCotizacion, TipoMovimientoInventario } from "@/src/generated/prisma/client";

export type QuoteFormState = { status: "idle" | "success" | "error"; message: string; cotizacionId?: string; codigo?: string };
export type QuoteActionResult = { ok: boolean; message: string; destinoId?: string; destino?: "pedido" | "venta" };
export type QuoteDetailPreview = {
  id: string;
  codigo: string;
  tipo: "TIENDA" | "PEDIDO";
  estado: string;
  especificaciones: string | null;
  imagenReferenciaUrl: string | null;
  fechaEntrega: string | null;
  creadoEn: string;
  subtotal: string;
  tasaImpuesto: string;
  impuesto: string;
  total: string;
  cliente: { nombreRazonSocial: string; tipoDocumento: string; numeroDocumento: string; telefono: string };
  vendedor: string;
  detalles: { id: string; codigoProducto: string; nombreProducto: string; colorNombre: string | null; cantidad: number; precioUnitario: string; total: string }[];
  destinoId: string | null;
};
type QuoteLineInput = { productoId: string; productoColorId: string | null; cantidad: number; precioUnitario: string };
type QuoteLine = { productoId: string | null; productoColorId: string | null; colorNombre: string | null; codigoProducto: string; nombreProducto: string; cantidad: number; precioUnitario: Prisma.Decimal; subtotal: Prisma.Decimal; impuesto: Prisma.Decimal; total: Prisma.Decimal };

class QuoteError extends Error {}
const money = (value: Prisma.Decimal) => value.toDecimalPlaces(2);
const code = (prefix: string) => `${prefix}-${new Date().toISOString().slice(0, 10).replaceAll("-", "")}-${randomUUID().slice(0, 8).toUpperCase()}`;

export async function getCotizacionDetailAction(cotizacionId: string): Promise<{ ok: true; quote: QuoteDetailPreview } | { ok: false; message: string }> {
  const session = await auth();
  if (!session?.user || !["ADMINISTRADOR", "VENDEDOR"].includes(session.user.role)) {
    return { ok: false, message: "Inicia sesión con una cuenta autorizada para consultar cotizaciones." };
  }
  if (typeof cotizacionId !== "string" || !cotizacionId || cotizacionId.length > 100) {
    return { ok: false, message: "No se encontró la cotización solicitada." };
  }

  const quote = await prisma.cotizacion.findUnique({
    where: { id: cotizacionId },
    include: {
      cliente: { select: { nombreRazonSocial: true, tipoDocumento: true, numeroDocumento: true, telefono: true } },
      vendedor: { select: { nombre: true, apellidos: true } },
      detalles: { orderBy: { nombreProducto: "asc" } },
      venta: { select: { id: true } },
      pedido: { select: { id: true } },
    },
  });
  if (!quote) return { ok: false, message: "No se encontró la cotización solicitada." };

  return {
    ok: true,
    quote: {
      id: quote.id,
      codigo: quote.codigo,
      tipo: quote.tipo,
      estado: quote.estado,
      especificaciones: quote.especificaciones,
      imagenReferenciaUrl: quote.imagenReferenciaUrl,
      fechaEntrega: quote.fechaEntrega?.toISOString() ?? null,
      creadoEn: quote.creadoEn.toISOString(),
      subtotal: quote.subtotal.toFixed(2),
      tasaImpuesto: quote.tasaImpuesto.toFixed(2),
      impuesto: quote.impuesto.toFixed(2),
      total: quote.total.toFixed(2),
      cliente: quote.cliente,
      vendedor: quote.vendedor.nombre.trim().split(/\s+/)[0] || quote.vendedor.nombre,
      detalles: quote.detalles.map((line) => ({
        id: line.id,
        codigoProducto: line.codigoProducto,
        nombreProducto: line.nombreProducto,
        colorNombre: line.colorNombre,
        cantidad: line.cantidad,
        precioUnitario: line.precioUnitario.toFixed(2),
        total: line.total.toFixed(2),
      })),
      destinoId: quote.tipo === "PEDIDO" ? quote.pedido?.id ?? null : quote.venta?.id ?? null,
    },
  };
}

function parseShopLines(raw: FormDataEntryValue | null): QuoteLineInput[] | null {
  if (typeof raw !== "string") return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value) || value.length < 1 || value.length > 20) return null;
    const lines = value.map((item): QuoteLineInput | null => {
      if (typeof item?.productoId !== "string" || !item.productoId || (item.productoColorId !== null && typeof item.productoColorId !== "string") || !Number.isSafeInteger(item.cantidad) || item.cantidad < 1 || item.cantidad > 999 || typeof item.precioUnitario !== "string" || !/^\d{1,10}(\.\d{1,2})?$/.test(item.precioUnitario) || Number(item.precioUnitario) <= 0) return null;
      return { productoId: item.productoId, productoColorId: item.productoColorId, cantidad: item.cantidad, precioUnitario: item.precioUnitario };
    });
    if (lines.some((line) => !line)) return null;
    return lines as QuoteLineInput[];
  } catch { return null; }
}

function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export async function createCotizacionAction(_previous: QuoteFormState, formData: FormData): Promise<QuoteFormState> {
  const session = await auth();
  if (!session?.user || !["ADMINISTRADOR", "VENDEDOR"].includes(session.user.role)) return { status: "error", message: "Inicia sesión con una cuenta autorizada para elaborar cotizaciones." };
  const clienteId = String(formData.get("clienteId") ?? "").trim();
  const tipo = String(formData.get("tipo") ?? "");
  if (!clienteId) return { status: "error", message: "Selecciona un cliente registrado." };
  if (!Object.values(TipoCotizacion).includes(tipo as TipoCotizacion)) return { status: "error", message: "Selecciona si el mueble es de tienda o es un pedido a medida." };
  const customer = await prisma.cliente.findUnique({ where: { id: clienteId }, select: { id: true } });
  if (!customer) return { status: "error", message: "El cliente seleccionado ya no existe." };

  const taxRate = new Prisma.Decimal(18);
  let lines: QuoteLine[];
  let specifications: string | null = null;
  let deliveryDate: Date | null = null;
  let referenceImageUrl: string | null = null;
  let referenceImageId: string | null = null;
  if (tipo === TipoCotizacion.TIENDA) {
    const inputs = parseShopLines(formData.get("items"));
    if (!inputs) return { status: "error", message: "Agrega productos, colores, cantidades y precios válidos." };
    const products = await prisma.producto.findMany({ where: { id: { in: [...new Set(inputs.map((line) => line.productoId))] } }, select: { id: true, codigo: true, nombre: true, precio: true, stock: true, colores: { select: { id: true, nombre: true, stock: true } } } });
    const quantities = new Map<string, number>();
    for (const input of inputs) {
      const product = products.find((item) => item.id === input.productoId);
      if (!product) return { status: "error", message: "Uno de los productos ya no está disponible." };
      const color = input.productoColorId ? product.colores.find((item) => item.id === input.productoColorId) : null;
      if ((product.colores.length > 0 && !color) || (product.colores.length === 0 && input.productoColorId)) return { status: "error", message: `Selecciona un color válido para ${product.nombre}.` };
      const productQty = (quantities.get(`p:${product.id}`) ?? 0) + input.cantidad;
      quantities.set(`p:${product.id}`, productQty);
      if (color) quantities.set(`c:${color.id}`, (quantities.get(`c:${color.id}`) ?? 0) + input.cantidad);
    }
    for (const [key, quantity] of quantities) {
      if (key.startsWith("p:")) {
        const product = products.find((item) => item.id === key.slice(2));
        if (product && quantity > product.stock) return { status: "error", message: `Stock insuficiente para ${product.nombre}. Disponible: ${product.stock}.` };
      } else {
        const color = products.flatMap((item) => item.colores).find((item) => item.id === key.slice(2));
        if (color && quantity > color.stock) return { status: "error", message: `Stock insuficiente para el color ${color.nombre}. Disponible: ${color.stock}.` };
      }
    }
    lines = inputs.map((input) => {
      const product = products.find((item) => item.id === input.productoId)!;
      const color = input.productoColorId ? product.colores.find((item) => item.id === input.productoColorId)! : null;
      const price = new Prisma.Decimal(input.precioUnitario);
      const total = money(price.mul(input.cantidad));
      const subtotal = money(total.div(new Prisma.Decimal(1).plus(taxRate.div(100))));
      const tax = total.minus(subtotal);
      return { productoId: product.id, productoColorId: color?.id ?? null, colorNombre: color?.nombre ?? null, codigoProducto: product.codigo, nombreProducto: product.nombre, cantidad: input.cantidad, precioUnitario: price, subtotal, impuesto: tax, total };
    });
  } else {
    const name = String(formData.get("tipoMueble") ?? "").trim();
    specifications = String(formData.get("especificaciones") ?? "").trim();
    const rawPrice = String(formData.get("precioAcordado") ?? "").trim();
    const rawDate = String(formData.get("fechaEntrega") ?? "").trim();
    const rawImageUrl = String(formData.get("imagenReferenciaUrl") ?? "").trim();
    const rawImageId = String(formData.get("imagenReferenciaId") ?? "").trim();
    if (name.length < 2 || name.length > 120 || specifications.length < 2 || specifications.length > 5000) return { status: "error", message: "Completa el tipo de mueble y las especificaciones solicitadas." };
    if (!/^\d{1,10}(\.\d{1,2})?$/.test(rawPrice) || Number(rawPrice) <= 0) return { status: "error", message: "El precio acordado debe ser mayor que cero y tener hasta dos decimales." };
    if (!validDate(rawDate)) return { status: "error", message: "Indica una fecha de entrega válida." };
    if (Boolean(rawImageUrl) !== Boolean(rawImageId)) return { status: "error", message: "La imagen de referencia está incompleta. Vuelve a seleccionarla." };
    if (rawImageUrl) {
      const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
      try {
        const parsed = new URL(rawImageUrl);
        if (!cloudName || parsed.protocol !== "https:" || parsed.hostname !== "res.cloudinary.com" || !parsed.pathname.startsWith(`/${cloudName}/image/upload/`) || !rawImageId.startsWith("muebleria/cotizaciones/")) {
          return { status: "error", message: "La imagen de referencia no pertenece a Cloudinary o no es válida." };
        }
      } catch {
        return { status: "error", message: "La URL de la imagen de referencia no es válida." };
      }
      referenceImageUrl = rawImageUrl;
      referenceImageId = rawImageId;
    }
    const total = new Prisma.Decimal(rawPrice);
    const subtotal = money(total.div(new Prisma.Decimal(1).plus(taxRate.div(100))));
    const tax = total.minus(subtotal);
    deliveryDate = new Date(`${rawDate}T00:00:00.000Z`);
    lines = [{ productoId: null, productoColorId: null, colorNombre: null, codigoProducto: "A_MEDIDA", nombreProducto: name, cantidad: 1, precioUnitario: subtotal, subtotal, impuesto: tax, total }];
  }

  const subtotal = money(lines.reduce((sum, line) => sum.plus(line.subtotal), new Prisma.Decimal(0)));
  const tax = money(lines.reduce((sum, line) => sum.plus(line.impuesto), new Prisma.Decimal(0)));
  const total = money(lines.reduce((sum, line) => sum.plus(line.total), new Prisma.Decimal(0)));
  try {
    const quote = await prisma.cotizacion.create({ data: { codigo: code("COT"), clienteId, vendedorId: session.user.id, tipo: tipo as TipoCotizacion, especificaciones: specifications, imagenReferenciaUrl: referenceImageUrl, imagenReferenciaId: referenceImageId, fechaEntrega: deliveryDate, subtotal, tasaImpuesto: taxRate, impuesto: tax, total, detalles: { create: lines } }, select: { id: true, codigo: true } });
    revalidatePath("/cotizaciones");
    return { status: "success", message: "Cotización elaborada correctamente.", cotizacionId: quote.id, codigo: quote.codigo };
  } catch {
    return { status: "error", message: "No se pudo guardar la cotización. Revisa los datos e inténtalo de nuevo." };
  }
}

export async function acceptCotizacionAction(cotizacionId: string): Promise<QuoteActionResult> {
  const session = await auth();
  if (!session?.user || !["ADMINISTRADOR", "VENDEDOR"].includes(session.user.role)) return { ok: false, message: "No tienes permiso para actualizar cotizaciones." };
  const changed = await prisma.cotizacion.updateMany({ where: { id: cotizacionId, estado: EstadoCotizacion.ELABORADA }, data: { estado: EstadoCotizacion.ACEPTADA } });
  if (!changed.count) return { ok: false, message: "La cotización ya no está disponible para aceptar." };
  revalidatePath("/cotizaciones");
  revalidatePath(`/cotizaciones/${cotizacionId}`);
  return { ok: true, message: "Cotización marcada como aceptada." };
}

export async function convertCotizacionAction(cotizacionId: string, tipoComprobanteRaw: string): Promise<QuoteActionResult> {
  const session = await auth();
  if (!session?.user || !["ADMINISTRADOR", "VENDEDOR"].includes(session.user.role)) return { ok: false, message: "No tienes permiso para convertir cotizaciones." };
  if (!Object.values(TipoComprobante).includes(tipoComprobanteRaw as TipoComprobante)) return { ok: false, message: "Selecciona un comprobante válido." };
  try {
    const converted = await prisma.$transaction(async (tx) => {
      const quote = await tx.cotizacion.findUnique({ where: { id: cotizacionId }, include: { cliente: { select: { tipoDocumento: true, numeroDocumento: true } }, detalles: true } });
      if (!quote) throw new QuoteError("No se encontró la cotización.");
      if (quote.estado !== EstadoCotizacion.ACEPTADA) throw new QuoteError("Primero marca la cotización como aceptada.");
      if (quote.tipo === TipoCotizacion.PEDIDO) {
        if (!quote.especificaciones || !quote.fechaEntrega) throw new QuoteError("La cotización a medida no tiene los datos necesarios para crear el pedido.");
        const orderCode = generateShortInternalCode("PED");
        const advance = money(quote.total.div(2));
        const quotedFurniture = quote.detalles.length ? quote.detalles : [{ nombreProducto: "Mueble a medida", total: quote.total, cantidad: 1 }];
        const order = await tx.pedido.create({ data: {
          codigo: orderCode,
          clienteId: quote.clienteId,
          vendedorId: session.user.id,
          tipoMueble: quotedFurniture.length === 2 ? `${quotedFurniture[0].nombreProducto} y ${quotedFurniture[1].nombreProducto}`.slice(0, 120) : `${quotedFurniture[0].nombreProducto} y ${quotedFurniture.length - 1} muebles más`.slice(0, 120),
          especificaciones: quote.especificaciones,
          imagenReferenciaUrl: quote.imagenReferenciaUrl,
          imagenReferenciaId: quote.imagenReferenciaId,
          precioAcordado: quote.total,
          anticipo: advance,
          saldoPendiente: quote.total.minus(advance),
          fechaEntrega: quote.fechaEntrega,
          cotizacionId: quote.id,
          muebles: { create: quotedFurniture.map((item) => ({ nombre: item.nombreProducto, especificaciones: quote.especificaciones!, imagenReferenciaUrl: quote.imagenReferenciaUrl, imagenReferenciaId: quote.imagenReferenciaId, precioAcordado: item.total })) },
        }, select: { id: true } });
        await tx.cotizacion.update({ where: { id: quote.id }, data: { estado: EstadoCotizacion.CONVERTIDA } });
        return { destino: "pedido" as const, id: order.id };
      }

      const tipoComprobante = tipoComprobanteRaw as TipoComprobante;
      if (tipoComprobante === TipoComprobante.FACTURA && (quote.cliente.tipoDocumento !== "RUC" || quote.cliente.numeroDocumento.length !== 11)) throw new QuoteError("Para emitir factura, el cliente debe tener RUC de 11 dígitos.");
      const grouped = new Map<string, number>();
      for (const line of quote.detalles) {
        if (!line.productoId) throw new QuoteError("La cotización tiene un producto de tienda inválido.");
        grouped.set(line.productoId, (grouped.get(line.productoId) ?? 0) + line.cantidad);
      }
      for (const [productId, quantity] of grouped) {
        const updated = await tx.producto.updateMany({ where: { id: productId, stock: { gte: quantity } }, data: { stock: { decrement: quantity } } });
        if (updated.count !== 1) throw new QuoteError("No hay stock suficiente para convertir la cotización. Actualiza la cotización o registra una reposición.");
      }
      for (const line of quote.detalles) {
        if (line.productoColorId) {
          const updated = await tx.productoColor.updateMany({ where: { id: line.productoColorId, productoId: line.productoId!, stock: { gte: line.cantidad } }, data: { stock: { decrement: line.cantidad } } });
          if (updated.count !== 1) throw new QuoteError(`Ya no hay stock suficiente del color ${line.colorNombre ?? "seleccionado"}.`);
        }
      }
      const saleCode = generateSaleCode();
      const sale = await tx.venta.create({ data: {
        codigo: saleCode, clienteId: quote.clienteId, vendedorId: session.user.id, tipoComprobante, subtotal: quote.subtotal,
        descuentoPorcentaje: new Prisma.Decimal(0), descuento: new Prisma.Decimal(0), tasaImpuesto: quote.tasaImpuesto,
        impuesto: quote.impuesto, total: quote.total, cotizacionId: quote.id,
        detalles: { create: quote.detalles.map((line) => ({ productoId: line.productoId, productoColorId: line.productoColorId, colorNombre: line.colorNombre, codigoProducto: line.codigoProducto, nombreProducto: line.nombreProducto, cantidad: line.cantidad, precioUnitario: line.precioUnitario, subtotal: line.subtotal, descuento: new Prisma.Decimal(0), impuesto: line.impuesto, total: line.total })) },
      }, select: { id: true } });
      await tx.movimientoInventario.createMany({ data: quote.detalles.map((line) => ({ tipo: TipoMovimientoInventario.VENTA, cantidad: -line.cantidad, notas: `Conversión ${quote.codigo}`, productoId: line.productoId!, productoColorId: line.productoColorId, ventaId: sale.id, usuarioId: session.user.id })) });
      await tx.cotizacion.update({ where: { id: quote.id }, data: { estado: EstadoCotizacion.CONVERTIDA } });
      return { destino: "venta" as const, id: sale.id };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    revalidatePath("/cotizaciones");
    revalidatePath(`/cotizaciones/${cotizacionId}`);
    revalidatePath("/pedidos");
    revalidatePath("/ventas");
    revalidatePath("/inventario");
    revalidatePath("/productos");
    return { ok: true, message: converted.destino === "pedido" ? "Cotización convertida en pedido. Se generó el adelanto requerido." : "Cotización convertida en venta y se actualizó el inventario.", destinoId: converted.id, destino: converted.destino };
  } catch (error) {
    if (error instanceof QuoteError) return { ok: false, message: error.message };
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034") return { ok: false, message: "El stock o el estado de la cotización cambió. Actualiza la página e inténtalo de nuevo." };
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return { ok: false, message: "La cotización ya se convirtió en una operación." };
    return { ok: false, message: "No se pudo convertir la cotización." };
  }
}
