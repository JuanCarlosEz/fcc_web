"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { isDateString, limaToday, localDayStart } from "@/lib/caja-period";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@/src/generated/prisma/client";

export type CashExpenseFormState = { status: "idle" | "error" | "success"; message: string };

export async function createEgresoAction(_previous: CashExpenseFormState, formData: FormData): Promise<CashExpenseFormState> {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMINISTRADOR") return { status: "error", message: "No tienes permiso para registrar egresos." };
  const proveedorId = String(formData.get("proveedorId") ?? "").trim();
  const concepto = String(formData.get("concepto") ?? "").trim();
  const importeRaw = String(formData.get("importe") ?? "").trim();
  const fecha = String(formData.get("fecha") ?? "").trim();
  if (!proveedorId || concepto.length < 2 || concepto.length > 300) return { status: "error", message: "Selecciona un proveedor y completa el concepto (hasta 300 caracteres)." };
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(importeRaw) || Number(importeRaw) <= 0) return { status: "error", message: "El importe debe ser mayor a cero y tener hasta dos decimales." };
  if (!isDateString(fecha) || fecha > limaToday()) return { status: "error", message: "Indica una fecha válida que no sea futura." };
  const provider = await prisma.proveedor.findUnique({ where: { id: proveedorId }, select: { nombreRazonSocial: true, activo: true } });
  if (!provider?.activo) return { status: "error", message: "El proveedor seleccionado no está registrado o está inactivo." };
  try { await prisma.egresoCaja.create({
    data: { id: randomUUID(), proveedor: provider.nombreRazonSocial, concepto, importe: new Prisma.Decimal(importeRaw), fecha: localDayStart(fecha), usuarioId: session.user.id },
  }); } catch { return { status: "error", message: "No se pudo registrar el egreso. Revisa los datos e inténtalo nuevamente." }; }
  revalidatePath("/caja");
  revalidatePath("/proveedores");
  if (formData.get("origen") === "proveedores") return { status: "success", message: "Pago al proveedor registrado correctamente." };
  redirect(`/caja?periodo=dia&dia=${fecha}&egreso=registrado`);
}
