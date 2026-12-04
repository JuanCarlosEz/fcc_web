"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@/src/generated/prisma/client";

export type CategoryActionResult = { ok: boolean; message: string };

async function canManageCategories() {
  const session = await auth();
  return !!session?.user && ["ADMINISTRADOR", "VENDEDOR"].includes(session.user.role);
}

function refreshCategoryViews() {
  revalidatePath("/productos");
  revalidatePath("/productos/nuevo");
  revalidatePath("/productos/[id]/editar", "page");
}

export async function createProductCategoryAction(nombre: string): Promise<CategoryActionResult> {
  if (!(await canManageCategories())) return { ok: false, message: "No tienes permiso para administrar categorías." };
  const normalized = nombre.trim().replace(/\s+/g, " ");
  if (normalized.length < 2 || normalized.length > 80) return { ok: false, message: "El nombre debe tener entre 2 y 80 caracteres." };
  try {
    await prisma.categoriaProducto.create({ data: { nombre: normalized } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { ok: false, message: "Ya existe una categoría con ese nombre." };
    }
    return { ok: false, message: "No se pudo agregar la categoría." };
  }
  refreshCategoryViews();
  return { ok: true, message: "Categoría agregada." };
}

export async function updateProductCategoryAction(id: string, nombre: string): Promise<CategoryActionResult> {
  if (!(await canManageCategories())) return { ok: false, message: "No tienes permiso para administrar categorías." };
  const normalized = nombre.trim().replace(/\s+/g, " ");
  if (!id || normalized.length < 2 || normalized.length > 80) return { ok: false, message: "El nombre debe tener entre 2 y 80 caracteres." };
  try {
    await prisma.categoriaProducto.update({ where: { id }, data: { nombre: normalized } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { ok: false, message: "Ya existe una categoría con ese nombre." };
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return { ok: false, message: "La categoría ya no existe." };
    }
    return { ok: false, message: "No se pudo actualizar la categoría." };
  }
  refreshCategoryViews();
  return { ok: true, message: "Categoría actualizada." };
}
