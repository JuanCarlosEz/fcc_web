"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { isDateString, limaToday } from "@/lib/caja-period";
import { prisma } from "@/lib/prisma";
import { Prisma, TipoMovimientoInventario } from "@/src/generated/prisma/client";

function intValue(raw: FormDataEntryValue | null, max = 99999999) {
  const value = String(raw ?? "").trim();
  if (!/^\d{1,8}$/.test(value) || Number(value) > max) return null;
  return Number(value);
}

function movementDate(raw: FormDataEntryValue | null) {
  const value = String(raw ?? "").trim();
  if (!isDateString(value) || value > limaToday()) return null;
  return new Date(`${value}T00:00:00.000Z`);
}

async function requireAdmin() {
  const session = await auth();
  return session?.user?.role === "ADMINISTRADOR" ? session.user : null;
}

function refreshInventory() {
  revalidatePath("/inventario");
  revalidatePath("/productos");
  revalidatePath("/ventas/nueva");
  revalidatePath("/proveedores");
}

export type StockMinimumState = { status: "idle" | "success" | "error"; message: string };
export type InventoryFormState = StockMinimumState;

export async function setStockMinimumAction(_previousState: StockMinimumState, formData: FormData): Promise<StockMinimumState> {
  const user = await requireAdmin();
  if (!user) return { status: "error", message: "Solo el administrador puede modificar el stock mínimo." };
  const productoId = String(formData.get("productoId") ?? "");
  const stockMinimo = intValue(formData.get("stockMinimo"));
  if (!productoId || stockMinimo === null) return { status: "error", message: "El stock mínimo debe ser un entero válido." };
  try {
    await prisma.producto.update({ where: { id: productoId }, data: { stockMinimo } });
  } catch {
    return { status: "error", message: "No se pudo guardar el stock mínimo de este producto." };
  }
  refreshInventory();
  return { status: "success", message: "Stock mínimo guardado." };
}

export async function restockInventoryAction(_previousState: InventoryFormState, formData: FormData): Promise<InventoryFormState> {
  const user = await requireAdmin();
  if (!user) return { status: "error", message: "Solo el administrador puede registrar reposiciones." };
  const proveedorId = String(formData.get("proveedorId") ?? "");
  const productoId = String(formData.get("productoId") ?? "");
  const productoColorId = String(formData.get("productoColorId") ?? "") || null;
  const cantidad = intValue(formData.get("cantidad"));
  const fecha = movementDate(formData.get("fecha"));
  const notas = String(formData.get("notas") ?? "").trim();
  if (!proveedorId || !productoId || cantidad === null || cantidad < 1 || !fecha || notas.length > 300) return { status: "error", message: "Completa la reposición con una cantidad y fecha válidas." };

  try {
    await prisma.$transaction(async (tx) => {
    const product = await tx.producto.findUnique({ where: { id: productoId }, select: { id: true, colores: { select: { id: true } } } });
    if (!product) throw new Error("El producto seleccionado ya no existe.");
    if (product.colores.length && !productoColorId) throw new Error("Selecciona el color que estás reponiendo.");
    if (!product.colores.length && productoColorId) throw new Error("El producto no tiene colores registrados.");
    if (productoColorId && !(await tx.productoColor.findFirst({ where: { id: productoColorId, productoId } }))) throw new Error("El color no corresponde al producto seleccionado.");
    if (!(await tx.proveedor.findUnique({ where: { id: proveedorId }, select: { id: true } }))) throw new Error("El proveedor seleccionado ya no existe.");
    await tx.producto.update({ where: { id: productoId }, data: { stock: { increment: cantidad } } });
    if (productoColorId) await tx.productoColor.update({ where: { id: productoColorId }, data: { stock: { increment: cantidad } } });
    await tx.proveedorProducto.upsert({ where: { proveedorId_productoId: { proveedorId, productoId } }, create: { proveedorId, productoId }, update: {} });
    await tx.movimientoInventario.create({ data: { tipo: TipoMovimientoInventario.REPOSICION, cantidad, notas: notas || null, productoId, productoColorId, proveedorId, usuarioId: user.id, fecha } });
    });
  } catch (error) {
    return { status: "error", message: error instanceof Error ? error.message : "No se pudo registrar la reposición." };
  }
  refreshInventory();
  return { status: "success", message: "Reposición registrada y existencias actualizadas." };
}

export async function adjustInventoryAction(formData: FormData) {
  const user = await requireAdmin();
  if (!user) throw new Error("Solo el administrador puede ajustar existencias.");
  const productoId = String(formData.get("productoId") ?? "");
  const productoColorId = String(formData.get("productoColorId") ?? "") || null;
  const nuevoStock = intValue(formData.get("nuevoStock"));
  const fecha = movementDate(formData.get("fecha"));
  const notas = String(formData.get("notas") ?? "").trim();
  if (!productoId || nuevoStock === null || !fecha || notas.length < 2 || notas.length > 300) throw new Error("Ingresa el stock final, una fecha válida y el motivo del ajuste.");

  await prisma.$transaction(async (tx) => {
    const product = await tx.producto.findUnique({ where: { id: productoId }, select: { id: true, stock: true, colores: { select: { id: true } } } });
    if (!product) throw new Error("El producto ya no existe.");
    let previousStock = product.stock;
    let delta = nuevoStock - previousStock;
    if (productoColorId) {
      const color = await tx.productoColor.findFirst({ where: { id: productoColorId, productoId }, select: { stock: true } });
      if (!color) throw new Error("El color no corresponde al producto.");
      previousStock = color.stock;
      delta = nuevoStock - previousStock;
      await tx.productoColor.update({ where: { id: productoColorId }, data: { stock: nuevoStock } });
    } else if (product.colores.length) {
      throw new Error("Selecciona un color para ajustar el stock de este producto.");
    }
    if (delta === 0) throw new Error("El nuevo stock coincide con el stock actual.");
    await tx.producto.update({ where: { id: productoId }, data: { stock: productoColorId ? { increment: delta } : nuevoStock } });
    await tx.movimientoInventario.create({ data: { tipo: TipoMovimientoInventario.AJUSTE, cantidad: delta, notas, productoId, productoColorId, usuarioId: user.id, fecha } });
  });
  refreshInventory();
}
