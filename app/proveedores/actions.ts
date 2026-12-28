"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@/src/generated/prisma/client";

export type SupplierFormState = { status: "idle" | "error" | "success"; message: string };
export type SupplierActionResult = { ok: boolean; message: string };

type SupplierInput = {
  nombreRazonSocial: string;
  personaContacto: string | null;
  telefono: string;
  correo: string | null;
  direccion: string | null;
  productoIds: string[];
};

function parseSupplierInput(formData: FormData): { data?: SupplierInput; error?: string } {
  const nombreRazonSocial = String(formData.get("nombreRazonSocial") ?? "").trim();
  const personaContactoRaw = String(formData.get("personaContacto") ?? "").trim();
  const telefono = String(formData.get("telefono") ?? "").trim();
  const correoRaw = String(formData.get("correo") ?? "").trim().toLowerCase();
  const direccionRaw = String(formData.get("direccion") ?? "").trim();
  const productoIds = [...new Set(formData.getAll("productoIds").map(String).filter(Boolean))];

  if (!nombreRazonSocial || nombreRazonSocial.length > 50) return { error: "El nombre o razón social es obligatorio y no puede superar los 50 caracteres." };
  if (!personaContactoRaw || personaContactoRaw.length > 50) return { error: "La persona de contacto es obligatoria y no puede superar los 50 caracteres." };
  if (!/^\d{9}$/.test(telefono)) return { error: "El teléfono debe contener exactamente 9 dígitos numéricos." };
  if (!correoRaw || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correoRaw) || correoRaw.length > 150) return { error: "El correo electrónico es obligatorio y debe tener un formato válido." };
  if (direccionRaw.length < 5 || direccionRaw.length > 250) return { error: "La dirección es obligatoria y debe tener entre 5 y 250 caracteres." };
  if (productoIds.length < 1 || productoIds.length > 100) return { error: "Selecciona al menos un producto que suministre el proveedor." };

  return { data: {
    nombreRazonSocial,
    personaContacto: personaContactoRaw || null,
    telefono,
    correo: correoRaw || null,
    direccion: direccionRaw || null,
    productoIds,
  } };
}

async function validateProducts(productIds: string[]) {
  const existingProducts = await prisma.producto.count({ where: { id: { in: productIds } } });
  return existingProducts === productIds.length;
}

function revalidateSupplierViews() {
  revalidatePath("/proveedores");
  revalidatePath("/inventario");
  revalidatePath("/caja");
  revalidatePath("/pedidos");
}

export async function createProveedorAction(_previous: SupplierFormState, formData: FormData): Promise<SupplierFormState> {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMINISTRADOR") return { status: "error", message: "Solo el administrador puede registrar proveedores." };
  const parsed = parseSupplierInput(formData);
  if (!parsed.data) return { status: "error", message: parsed.error ?? "Revisa los datos ingresados." };
  const { productoIds, ...supplierData } = parsed.data;
  if (!(await validateProducts(productoIds))) return { status: "error", message: "Uno de los productos seleccionados ya no existe." };
  try { await prisma.proveedor.create({
    data: {
      ...supplierData,
      productos: { create: productoIds.map((productoId) => ({ producto: { connect: { id: productoId } } })) },
    },
  }); } catch { return { status: "error", message: "No se pudo registrar el proveedor. Revisa los datos e inténtalo nuevamente." }; }
  revalidateSupplierViews();
  return { status: "success", message: "Proveedor registrado correctamente." };
}

export async function updateProveedorAction(proveedorId: string, _previous: SupplierFormState, formData: FormData): Promise<SupplierFormState> {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMINISTRADOR") return { status: "error", message: "Solo el administrador puede actualizar proveedores." };
  if (!proveedorId) return { status: "error", message: "No se encontró el proveedor." };

  const parsed = parseSupplierInput(formData);
  if (!parsed.data) return { status: "error", message: parsed.error ?? "Revisa los datos ingresados." };
  const { productoIds, ...supplierData } = parsed.data;
  if (!(await validateProducts(productoIds))) return { status: "error", message: "Uno de los productos seleccionados ya no existe." };

  try {
    await prisma.$transaction(async (tx) => {
      await tx.proveedor.update({ where: { id: proveedorId }, data: supplierData });
      const current = await tx.proveedorProducto.findMany({ where: { proveedorId }, select: { productoId: true } });
      const wanted = new Set(productoIds);
      const currentIds = new Set(current.map((item) => item.productoId));
      const removedIds = [...currentIds].filter((id) => !wanted.has(id));
      const addedIds = productoIds.filter((id) => !currentIds.has(id));
      if (removedIds.length) await tx.proveedorProducto.deleteMany({ where: { proveedorId, productoId: { in: removedIds } } });
      if (addedIds.length) await tx.proveedorProducto.createMany({ data: addedIds.map((productoId) => ({ proveedorId, productoId })) });
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") return { status: "error", message: "No se encontró el proveedor que deseas actualizar." };
    return { status: "error", message: "No se pudieron actualizar los datos del proveedor. Inténtalo nuevamente." };
  }
  revalidateSupplierViews();
  return { status: "success", message: "Proveedor actualizado correctamente." };
}

export async function deleteProveedorAction(proveedorId: string): Promise<SupplierActionResult> {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMINISTRADOR") return { ok: false, message: "Solo el administrador puede eliminar proveedores." };
  if (!proveedorId) return { ok: false, message: "No se encontró el proveedor." };

  const provider = await prisma.proveedor.findUnique({
    where: { id: proveedorId },
    select: { id: true, nombreRazonSocial: true, _count: { select: { movimientos: true, pedidos: true } } },
  });
  if (!provider) return { ok: false, message: "El proveedor ya no existe." };
  if (provider._count.movimientos || provider._count.pedidos) {
    return { ok: false, message: "No se puede eliminar este proveedor porque tiene movimientos de inventario o pedidos asociados." };
  }
  try {
    await prisma.proveedor.delete({ where: { id: proveedorId } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && ["P2003", "P2014"].includes(error.code)) {
      return { ok: false, message: "No se puede eliminar este proveedor porque tiene operaciones asociadas." };
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") return { ok: false, message: "El proveedor ya no existe." };
    return { ok: false, message: "No se pudo eliminar el proveedor. Inténtalo nuevamente." };
  }
  revalidateSupplierViews();
  return { ok: true, message: `Proveedor ${provider.nombreRazonSocial} eliminado correctamente.` };
}
