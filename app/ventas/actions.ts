"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { generateSaleCode } from "@/lib/sale-code";
import { Prisma, TipoComprobante } from "@/src/generated/prisma/client";

export type SaleFormState = {
  status: "idle" | "success" | "error";
  message: string;
  ventaId?: string;
  codigo?: string;
};

type SaleLineInput = { productoId: string; productoColorId: string | null; cantidad: number };
type ComputedLine = {
  productoId: string;
  productoColorId: string | null;
  colorNombre: string | null;
  codigoProducto: string;
  nombreProducto: string;
  cantidad: number;
  precioUnitario: Prisma.Decimal;
  subtotal: Prisma.Decimal;
  descuento: Prisma.Decimal;
  impuesto: Prisma.Decimal;
  total: Prisma.Decimal;
};
type BaseLine = Omit<ComputedLine, "descuento" | "impuesto" | "total"> & { importeBruto: Prisma.Decimal };

class SaleValidationError extends Error {}

function parseLines(raw: FormDataEntryValue | null): SaleLineInput[] | null {
  if (typeof raw !== "string") return null;
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data) || data.length < 1 || data.length > 30) return null;
    const quantities = new Map<string, SaleLineInput>();
    for (const item of data) {
      if (typeof item?.productoId !== "string" || item.productoId.length < 1 || (item.productoColorId !== null && (typeof item.productoColorId !== "string" || item.productoColorId.length < 1)) || !Number.isSafeInteger(item.cantidad) || item.cantidad < 1 || item.cantidad > 999) return null;
      const key = `${item.productoId}::${item.productoColorId ?? ""}`;
      const existing = quantities.get(key);
      quantities.set(key, { productoId: item.productoId, productoColorId: item.productoColorId, cantidad: (existing?.cantidad ?? 0) + item.cantidad });
    }
    if ([...quantities.values()].some(({ cantidad }) => cantidad > 999)) return null;
    return [...quantities.values()];
  } catch {
    return null;
  }
}

function money(value: Prisma.Decimal) {
  return value.toDecimalPlaces(2);
}

export async function createSaleAction(
  _previousState: SaleFormState,
  formData: FormData,
): Promise<SaleFormState> {
  const session = await auth();
  if (!session?.user || !["ADMINISTRADOR", "VENDEDOR"].includes(session.user.role)) {
    return { status: "error", message: "Inicia sesión con una cuenta autorizada para registrar ventas." };
  }

  const clienteId = String(formData.get("clienteId") ?? "");
  const tipo = String(formData.get("tipoComprobante") ?? "");
  const rawDiscount = String(formData.get("descuentoPorcentaje") ?? "0").trim();
  const lines = parseLines(formData.get("items"));
  if (!clienteId) return { status: "error", message: "Selecciona un cliente registrado." };
  if (!Object.values(TipoComprobante).includes(tipo as TipoComprobante)) {
    return { status: "error", message: "Selecciona un tipo de comprobante válido." };
  }
  if (!/^(?:\d{1,2})(?:\.\d{1,2})?$|^100(?:\.00?)?$/.test(rawDiscount) || Number(rawDiscount) > 100) {
    return { status: "error", message: "El descuento debe ser un porcentaje entre 0 y 100." };
  }
  if (!lines) return { status: "error", message: "Agrega al menos un producto y verifica las cantidades." };

  const client = await prisma.cliente.findUnique({ where: { id: clienteId }, select: { id: true, tipoDocumento: true, numeroDocumento: true } });
  if (!client) return { status: "error", message: "El cliente seleccionado ya no existe." };
  if (tipo === "FACTURA" && (client.tipoDocumento !== "RUC" || client.numeroDocumento.length !== 11)) {
    return { status: "error", message: "Para emitir una factura, selecciona un cliente registrado con RUC de 11 dígitos." };
  }

  const descuentoPorcentaje = new Prisma.Decimal(rawDiscount);
  const tasaImpuesto = new Prisma.Decimal(18);
  const codigo = generateSaleCode();

  try {
    const venta = await prisma.$transaction(async (tx) => {
      const products = await tx.producto.findMany({
        where: { id: { in: [...new Set(lines.map((line) => line.productoId))] } },
        select: { id: true, codigo: true, nombre: true, precio: true, stock: true, colores: { select: { id: true, nombre: true, stock: true } } },
      });
      if (products.length !== new Set(lines.map((line) => line.productoId)).size) throw new SaleValidationError("Uno o más productos ya no están disponibles.");

      const baseLines: BaseLine[] = [];

      for (const line of lines) {
        const product = products.find((item) => item.id === line.productoId);
        if (!product) throw new SaleValidationError("Uno o más productos ya no están disponibles.");
        const color = line.productoColorId ? product.colores.find((item) => item.id === line.productoColorId) : null;
        if ((product.colores.length > 0 && !color) || (product.colores.length === 0 && line.productoColorId)) {
          throw new SaleValidationError(`Selecciona un color válido para ${product.nombre}.`);
        }
        const stockUpdate = await tx.producto.updateMany({
          where: { id: product.id, stock: { gte: line.cantidad } },
          data: { stock: { decrement: line.cantidad } },
        });
        if (stockUpdate.count !== 1) {
          throw new SaleValidationError(`Stock insuficiente para ${product.nombre}. Disponible: ${product.stock} unidades.`);
        }
        if (color) {
          const colorUpdate = await tx.productoColor.updateMany({ where: { id: color.id, productoId: product.id, stock: { gte: line.cantidad } }, data: { stock: { decrement: line.cantidad } } });
          if (colorUpdate.count !== 1) throw new SaleValidationError(`Stock insuficiente del color ${color.nombre} para ${product.nombre}. Disponible: ${color.stock} unidades.`);
        }

        const importeBruto = money(product.precio.mul(line.cantidad));
        const subtotal = money(importeBruto.div(new Prisma.Decimal(1).plus(tasaImpuesto.div(100))));
        baseLines.push({
          productoId: product.id,
          productoColorId: color?.id ?? null,
          colorNombre: color?.nombre ?? null,
          codigoProducto: product.codigo,
          nombreProducto: product.nombre,
          cantidad: line.cantidad,
          precioUnitario: product.precio,
          subtotal,
          importeBruto,
        });
      }

      const importeBrutoVenta = money(baseLines.reduce((sum, line) => sum.plus(line.importeBruto), new Prisma.Decimal(0)));
      const descuentoBruto = money(importeBrutoVenta.mul(descuentoPorcentaje).div(100));
      const totalVenta = importeBrutoVenta.minus(descuentoBruto);
      const subtotalAntesDescuento = money(importeBrutoVenta.div(new Prisma.Decimal(1).plus(tasaImpuesto.div(100))));
      const subtotalVenta = money(totalVenta.div(new Prisma.Decimal(1).plus(tasaImpuesto.div(100))));
      const descuentoVenta = subtotalAntesDescuento.minus(subtotalVenta);
      const impuestoVenta = totalVenta.minus(subtotalVenta);
      let brutoDescuentoAsignado = new Prisma.Decimal(0);
      let descuentoAsignado = new Prisma.Decimal(0);
      let impuestoAsignado = new Prisma.Decimal(0);
      let subtotalAsignado = new Prisma.Decimal(0);
      const computedLines: ComputedLine[] = baseLines.map((line, index) => {
        const isLast = index === baseLines.length - 1;
        const descuentoBrutoLinea = isLast
          ? descuentoBruto.minus(brutoDescuentoAsignado)
          : money(line.importeBruto.mul(descuentoPorcentaje).div(100));
        const subtotalLinea = isLast ? subtotalAntesDescuento.minus(subtotalAsignado) : line.subtotal;
        const descuento = isLast ? descuentoVenta.minus(descuentoAsignado) : money(descuentoBrutoLinea.div(new Prisma.Decimal(1).plus(tasaImpuesto.div(100))));
        const impuesto = isLast
          ? impuestoVenta.minus(impuestoAsignado)
          : line.importeBruto.minus(descuentoBrutoLinea).minus(subtotalLinea.minus(descuento));
        const { importeBruto: _importeBruto, ...computedLine } = line;
        brutoDescuentoAsignado = brutoDescuentoAsignado.plus(descuentoBrutoLinea);
        descuentoAsignado = descuentoAsignado.plus(descuento);
        impuestoAsignado = impuestoAsignado.plus(impuesto);
        subtotalAsignado = subtotalAsignado.plus(subtotalLinea);
        return { ...computedLine, subtotal: subtotalLinea, descuento, impuesto, total: subtotalLinea.minus(descuento).plus(impuesto) };
      });

      const venta = await tx.venta.create({
        data: {
          codigo,
          clienteId,
          vendedorId: session.user.id,
          tipoComprobante: tipo as TipoComprobante,
          subtotal: money(subtotalVenta),
          descuentoPorcentaje,
          descuento: money(descuentoVenta),
          tasaImpuesto,
          impuesto: money(impuestoVenta),
          total: money(totalVenta),
          detalles: { create: computedLines },
        },
        select: { id: true, codigo: true },
      });
      await tx.movimientoInventario.createMany({ data: computedLines.map((line) => ({ tipo: "VENTA", cantidad: -line.cantidad, notas: `Venta ${codigo}`, productoId: line.productoId, productoColorId: line.productoColorId, ventaId: venta.id, usuarioId: session.user.id })) });
      return venta;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

    revalidatePath("/ventas");
    revalidatePath("/productos");
    revalidatePath("/inventario");
    return { status: "success", message: "La venta se registró correctamente.", ventaId: venta.id, codigo: venta.codigo };
  } catch (error) {
    if (error instanceof SaleValidationError) return { status: "error", message: error.message };
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034") {
      return { status: "error", message: "El stock cambió mientras se procesaba la venta. Actualiza la página y vuelve a intentarlo." };
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { status: "error", message: "No se pudo asignar un código único a la venta. Vuelve a intentarlo." };
    }
    return { status: "error", message: "No se pudo registrar la venta. Revisa los datos e inténtalo nuevamente." };
  }
}
