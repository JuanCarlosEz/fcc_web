"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { Prisma, TipoDocumentoCliente } from "@/src/generated/prisma/client";

export type ClientFormState = {
  status: "idle" | "error" | "success";
  message: string;
};

type ClientInput = {
  nombreRazonSocial: string;
  tipoDocumento: TipoDocumentoCliente;
  numeroDocumento: string;
  telefono: string;
};

function parseClientInput(formData: FormData): { data?: ClientInput; error?: string } {
  const nombreRazonSocial = String(formData.get("nombreRazonSocial") ?? "").trim();
  const rawTipoDocumento = String(formData.get("tipoDocumento") ?? "");
  const numeroDocumento = String(formData.get("numeroDocumento") ?? "").trim();
  const telefono = String(formData.get("telefono") ?? "").trim();

  if (!nombreRazonSocial) return { error: "El nombre o razón social es obligatorio." };
  if (nombreRazonSocial.length < 2 || nombreRazonSocial.length > 150) {
    return { error: "El nombre o razón social debe tener entre 2 y 150 caracteres." };
  }

  if (!Object.values(TipoDocumentoCliente).includes(rawTipoDocumento as TipoDocumentoCliente)) {
    return { error: "Selecciona un tipo de documento válido." };
  }
  const tipoDocumento = rawTipoDocumento as TipoDocumentoCliente;
  const documentRules: Record<TipoDocumentoCliente, { pattern: RegExp; message: string }> = {
    DNI: { pattern: /^\d{8}$/, message: "El DNI debe contener exactamente 8 dígitos." },
    RUC: { pattern: /^\d{10,11}$/, message: "El RUC debe contener entre 10 y 11 dígitos." },
    CARNET_EXTRANJERIA: { pattern: /^\d{4,12}$/, message: "El Carnet de Extranjería debe contener entre 4 y 12 dígitos." },
  };
  if (!documentRules[tipoDocumento].pattern.test(numeroDocumento)) return { error: documentRules[tipoDocumento].message };

  if (!/^\d{9}$/.test(telefono)) return { error: "El teléfono debe contener exactamente 9 dígitos numéricos." };

  return {
    data: { nombreRazonSocial, tipoDocumento, numeroDocumento, telefono },
  };
}

async function canManageClients() {
  const session = await auth();
  return session?.user && ["ADMINISTRADOR", "VENDEDOR"].includes(session.user.role);
}

function isUniqueDocumentError(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

export async function createClientAction(
  _previousState: ClientFormState,
  formData: FormData,
): Promise<ClientFormState> {
  const session = await auth();
  if (!session?.user || !["ADMINISTRADOR", "VENDEDOR"].includes(session.user.role)) {
    return { status: "error", message: "Inicia sesión con una cuenta autorizada para registrar clientes." };
  }

  const parsed = parseClientInput(formData);
  if (!parsed.data) return { status: "error", message: parsed.error ?? "Revisa los datos ingresados." };

  try {
    await prisma.cliente.create({ data: { ...parsed.data, creadoPorId: session.user.id } });
  } catch (error) {
    if (isUniqueDocumentError(error)) {
      return { status: "error", message: "Ya existe un cliente con ese DNI o RUC." };
    }
    return { status: "error", message: "No se pudo registrar el cliente. Inténtalo nuevamente." };
  }

  revalidatePath("/clientes");
  return { status: "success", message: "Cliente registrado correctamente." };
}

export async function updateClientAction(
  clientId: string,
  _previousState: ClientFormState,
  formData: FormData,
): Promise<ClientFormState> {
  if (!(await canManageClients())) {
    return { status: "error", message: "Inicia sesión con una cuenta autorizada para actualizar clientes." };
  }
  if (typeof clientId !== "string" || !clientId) {
    return { status: "error", message: "No se encontró el cliente." };
  }

  const parsed = parseClientInput(formData);
  if (!parsed.data) return { status: "error", message: parsed.error ?? "Revisa los datos ingresados." };

  try {
    await prisma.cliente.update({ where: { id: clientId }, data: parsed.data });
  } catch (error) {
    if (isUniqueDocumentError(error)) {
      return { status: "error", message: "Ya existe otro cliente con ese DNI o RUC." };
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return { status: "error", message: "No se encontró el cliente que intentas actualizar." };
    }
    return { status: "error", message: "No se pudo actualizar el cliente. Inténtalo nuevamente." };
  }

  revalidatePath("/clientes");
  revalidatePath(`/clientes/${clientId}/editar`);
  return { status: "success", message: "Cliente actualizado correctamente." };
}

export type DeleteClientResult = { ok: boolean; message: string };

export type ClientPurchaseHistoryItem = {
  id: string;
  codigo: string;
  tipoComprobante: string;
  creadoEn: string;
  total: string;
  vendedor: string;
  detalles: { codigoProducto: string; nombreProducto: string; cantidad: number; total: string }[];
};

export type ClientPurchaseHistoryResult =
  | { ok: true; purchases: ClientPurchaseHistoryItem[] }
  | { ok: false; message: string };

export async function getClientPurchaseHistoryAction(clientId: string): Promise<ClientPurchaseHistoryResult> {
  if (!(await canManageClients())) return { ok: false, message: "Inicia sesión con una cuenta autorizada para consultar clientes." };
  if (typeof clientId !== "string" || !clientId || clientId.length > 100) {
    return { ok: false, message: "No se encontró el cliente solicitado." };
  }

  const clientExists = await prisma.cliente.findUnique({ where: { id: clientId }, select: { id: true } });
  if (!clientExists) return { ok: false, message: "No se encontró el cliente solicitado." };

  const sales = await prisma.venta.findMany({
    where: { clienteId: clientId },
    orderBy: { creadoEn: "desc" },
    select: {
      id: true,
      codigo: true,
      tipoComprobante: true,
      creadoEn: true,
      total: true,
      vendedor: { select: { nombre: true, apellidos: true } },
      detalles: { select: { codigoProducto: true, nombreProducto: true, cantidad: true, total: true }, orderBy: { nombreProducto: "asc" } },
    },
  });

  return {
    ok: true,
    purchases: sales.map((sale) => ({
      id: sale.id,
      codigo: sale.codigo,
      tipoComprobante: sale.tipoComprobante,
      creadoEn: sale.creadoEn.toISOString(),
      total: sale.total.toFixed(2),
      vendedor: `${sale.vendedor.nombre} ${sale.vendedor.apellidos}`.trim(),
      detalles: sale.detalles.map((item) => ({ ...item, total: item.total.toFixed(2) })),
    })),
  };
}

export async function deleteClientAction(clientId: string): Promise<DeleteClientResult> {
  if (!(await canManageClients())) {
    return { ok: false, message: "No tienes permiso para eliminar clientes." };
  }
  if (typeof clientId !== "string" || !clientId) {
    return { ok: false, message: "No se encontró el cliente." };
  }

  try {
    await prisma.cliente.delete({ where: { id: clientId } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return { ok: false, message: "El cliente ya no existe." };
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && ["P2003", "P2014"].includes(error.code)) {
      return {
        ok: false,
        message: "No se puede eliminar este cliente porque tiene cotizaciones, pedidos o ventas asociados.",
      };
    }
    return { ok: false, message: "No se pudo eliminar el cliente. Inténtalo nuevamente." };
  }

  revalidatePath("/clientes");
  return { ok: true, message: "Cliente eliminado correctamente." };
}
