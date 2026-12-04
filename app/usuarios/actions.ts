"use server";

import { hash } from "bcryptjs";
import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { Prisma, Rol } from "@/src/generated/prisma/client";

export type CreateVendorState = {
  status: "idle" | "success" | "error";
  message: string;
};

export async function createVendorAction(
  _previousState: CreateVendorState,
  formData: FormData,
): Promise<CreateVendorState> {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMINISTRADOR") {
    return { status: "error", message: "No tienes permiso para registrar usuarios." };
  }

  const nombres = String(formData.get("nombres") ?? "").trim();
  const apellidos = String(formData.get("apellidos") ?? "").trim();
  const correo = String(formData.get("correo") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (nombres.length < 2 || nombres.length > 80 || apellidos.length < 2 || apellidos.length > 80) {
    return { status: "error", message: "Ingresa nombres y apellidos de 2 a 80 caracteres." };
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo) || correo.length > 254) {
    return { status: "error", message: "Ingresa un correo válido para usarlo como usuario." };
  }

  if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
    return { status: "error", message: "La contraseña debe tener al menos 8 caracteres y no superar 72 bytes." };
  }

  if (password !== confirmPassword) {
    return { status: "error", message: "Las contraseñas no coinciden." };
  }

  try {
    const passwordHash = await hash(password, 12);
    await prisma.usuario.create({
      data: {
        nombre: nombres,
        apellidos,
        correo,
        passwordHash,
        rol: Rol.VENDEDOR,
      },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { status: "error", message: "Ya existe un usuario registrado con ese correo." };
    }
    return { status: "error", message: "No se pudo registrar el vendedor. Inténtalo nuevamente." };
  }

  revalidatePath("/usuarios");
  revalidatePath("/usuarios/nuevo");
  return { status: "success", message: `Se registró a ${nombres} ${apellidos} con el rol Vendedor.` };
}

export type UpdateUserStatusResult = {
  ok: boolean;
  message: string;
};

export async function updateUserStatusAction(
  userId: string,
  active: boolean,
): Promise<UpdateUserStatusResult> {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMINISTRADOR") {
    return { ok: false, message: "No tienes permiso para cambiar estados de usuarios." };
  }

  if (typeof userId !== "string" || !userId || typeof active !== "boolean") {
    return { ok: false, message: "La solicitud no es válida." };
  }

  if (userId === session.user.id && !active) {
    return { ok: false, message: "No puedes desactivar tu propia cuenta." };
  }

  const user = await prisma.usuario.findUnique({
    where: { id: userId },
    select: { id: true, activo: true, rol: true },
  });

  if (!user) return { ok: false, message: "No se encontró ese usuario." };
  if (user.activo === active) return { ok: true, message: "El estado ya estaba actualizado." };

  if (!active && user.rol === Rol.ADMINISTRADOR) {
    const activeAdmins = await prisma.usuario.count({
      where: { rol: Rol.ADMINISTRADOR, activo: true },
    });
    if (activeAdmins <= 1) {
      return { ok: false, message: "Debe quedar al menos un administrador activo." };
    }
  }

  try {
    await prisma.usuario.update({ where: { id: userId }, data: { activo: active } });
  } catch {
    return { ok: false, message: "No se pudo actualizar el estado. Inténtalo nuevamente." };
  }

  revalidatePath("/usuarios");
  return {
    ok: true,
    message: `Se ${active ? "activó" : "desactivó"} a la cuenta correctamente.`,
  };
}
