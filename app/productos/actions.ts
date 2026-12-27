"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getNextProductCode } from "@/lib/product-code";
import { Prisma } from "@/src/generated/prisma/client";

export type ProductFormState = {
  status: "idle" | "success" | "error";
  message: string;
};

type ProductInput = {
  codigo: string;
  nombre: string;
  descripcion: string | null;
  caracteristicas: string | null;
  categoriaId: string;
  alto: Prisma.Decimal | null;
  ancho: Prisma.Decimal | null;
  profundidad: Prisma.Decimal | null;
  precio: Prisma.Decimal;
  imagenUrl: string | null;
  imagenPublicId: string | null;
  imagenesUrl: string[];
  imagenesPublicId: string[];
  stock: number;
};

function parseProductImages(formData: FormData, colors: string[] = []): { data?: Pick<ProductInput, "imagenUrl" | "imagenPublicId" | "imagenesUrl" | "imagenesPublicId"> & { imagenesColor: string[] }; error?: string } {
  const legacyUrl = String(formData.get("imagenUrl") ?? "").trim();
  const legacyId = String(formData.get("imagenPublicId") ?? "").trim();
  let imagenesUrl: unknown;
  let imagenesPublicId: unknown;
  let imagenesColor: unknown;
  try {
    imagenesUrl = JSON.parse(String(formData.get("imagenesUrl") ?? "[]"));
    imagenesPublicId = JSON.parse(String(formData.get("imagenesPublicId") ?? "[]"));
    imagenesColor = JSON.parse(String(formData.get("imagenesColor") ?? "[]"));
  } catch {
    return { error: "La lista de imágenes no tiene un formato válido." };
  }
  const urls = Array.isArray(imagenesUrl) ? imagenesUrl.map((value) => String(value).trim()).filter(Boolean) : [];
  const publicIds = Array.isArray(imagenesPublicId) ? imagenesPublicId.map((value) => String(value).trim()).filter(Boolean) : [];
  if (!urls.length && legacyUrl) urls.push(legacyUrl);
  if (!publicIds.length && legacyId) publicIds.push(legacyId);
  if (urls.length > 20 || publicIds.length > 20 || urls.length !== publicIds.length) return { error: "Registra hasta 20 imágenes válidas para el producto." };
  if (!urls.length) return { data: { imagenUrl: null, imagenPublicId: null, imagenesUrl: [], imagenesPublicId: [], imagenesColor: [] } };

  const canonical = new Map(colors.map((color) => [color.toLocaleLowerCase(), color]));
  const rawColors = Array.isArray(imagenesColor) ? imagenesColor.map((value) => String(value ?? "").trim()) : [];
  const imageColors = urls.map((_, index) => canonical.get((rawColors[index] ?? "").toLocaleLowerCase()) ?? "");

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  if (!cloudName) return { error: "La imagen no tiene datos válidos de Cloudinary." };
  for (const [index, imagenUrl] of urls.entries()) {
    try {
      const parsedUrl = new URL(imagenUrl);
      if (parsedUrl.protocol !== "https:" || parsedUrl.hostname !== "res.cloudinary.com" || !parsedUrl.pathname.startsWith(`/${cloudName}/image/upload/`)) {
        return { error: "Una de las imágenes no pertenece a Cloudinary." };
      }
    } catch {
      return { error: "Una de las URL de imagen no es válida." };
    }
    if (!publicIds[index]?.startsWith("muebleria/productos/")) return { error: "Una de las imágenes no pertenece a la carpeta de productos de Cloudinary." };
  }
  return { data: { imagenUrl: urls[0], imagenPublicId: publicIds[0], imagenesUrl: urls, imagenesPublicId: publicIds, imagenesColor: imageColors } };
}

function parseDecimal(
  raw: string,
  label: string,
  required: boolean,
  maxIntegerDigits: number,
): { value?: Prisma.Decimal | null; error?: string } {
  const value = raw.trim();
  if (!value) {
    return required
      ? { error: `Ingresa el ${label.toLowerCase()}.` }
      : { value: null };
  }
  const pattern = new RegExp(`^\\d{1,${maxIntegerDigits}}(\\.\\d{1,2})?$`);
  if (!pattern.test(value) || Number(value) <= 0) {
    return { error: `${label} debe ser un número mayor que cero, con hasta dos decimales.` };
  }
  return { value: new Prisma.Decimal(value) };
}

function parseProductInput(formData: FormData, codeOverride?: string): { data?: ProductInput; colors?: string[]; error?: string } {
  const codigo = (codeOverride ?? String(formData.get("codigo") ?? "")).trim().toUpperCase();
  const nombre = String(formData.get("nombre") ?? "").trim();
  const categoriaId = String(formData.get("categoriaId") ?? "").trim();
  const descripcion = String(formData.get("descripcion") ?? "").trim();
  const caracteristicas = String(formData.get("caracteristicas") ?? "").trim();
  const rawStock = String(formData.get("stock") ?? "0").trim();

  if ((codeOverride === undefined || codigo) && !/^[A-Z0-9_-]{2,40}$/.test(codigo)) {
    return { error: "El código debe tener entre 2 y 40 caracteres: letras, números, guion o guion bajo." };
  }
  if (nombre.length < 2 || nombre.length > 120) {
    return { error: "El nombre debe tener entre 2 y 120 caracteres." };
  }
  if (categoriaId.length < 1 || categoriaId.length > 100) {
    return { error: "Selecciona una categoría válida." };
  }
  if (descripcion.length > 5000 || caracteristicas.length > 5000) {
    return { error: "La descripción y las características no pueden superar 5000 caracteres." };
  }
  if (!/^\d{1,8}$/.test(rawStock)) return { error: "El stock debe ser un número entero igual o mayor que cero." };

  const price = parseDecimal(String(formData.get("precio") ?? ""), "Precio", true, 10);
  if (price.error) return { error: price.error };
  const height = parseDecimal(String(formData.get("alto") ?? ""), "Alto", false, 6);
  if (height.error) return { error: height.error };
  const width = parseDecimal(String(formData.get("ancho") ?? ""), "Ancho", false, 6);
  if (width.error) return { error: width.error };
  const depth = parseDecimal(String(formData.get("profundidad") ?? ""), "Profundidad", false, 6);
  if (depth.error) return { error: depth.error };

  const rawColors = String(formData.get("colores") ?? "");
  const colors = [...new Map(
    rawColors
      .split(/[\n,]/)
      .map((color) => color.trim())
      .filter(Boolean)
      .map((color) => [color.toLocaleLowerCase(), color]),
  ).values()];
  if (colors.length > 20 || colors.some((color) => color.length > 40)) {
    return { error: "Registra hasta 20 colores. Cada nombre puede tener un máximo de 40 caracteres." };
  }

  return {
    data: {
      codigo,
      nombre,
      descripcion: descripcion || null,
      caracteristicas: caracteristicas || null,
      categoriaId,
      alto: height.value ?? null,
      ancho: width.value ?? null,
      profundidad: depth.value ?? null,
      precio: price.value as Prisma.Decimal,
      imagenUrl: null,
      imagenPublicId: null,
      imagenesUrl: [],
      imagenesPublicId: [],
      stock: Number(rawStock),
    },
    colors,
  };
}

function parseColorHexes(formData: FormData): Map<string, string> {
  const hexes = new Map<string, string>();
  try {
    const parsed: unknown = JSON.parse(String(formData.get("coloresHex") ?? "[]"));
    if (Array.isArray(parsed)) {
      for (const item of parsed) {
        const nombre = String(item?.nombre ?? "").trim().toLocaleLowerCase();
        const hex = String(item?.hex ?? "").trim().toLowerCase();
        if (nombre && /^#[0-9a-f]{6}$/.test(hex)) hexes.set(nombre, hex);
      }
    }
  } catch {
    // Si el JSON no es válido, los colores se guardan sin tono.
  }
  return hexes;
}

async function isProductAdministrator() {
  const session = await auth();
  return session?.user?.role === "ADMINISTRADOR";
}

function isKnownDatabaseError(error: unknown, codes: string[]) {
  return error instanceof Prisma.PrismaClientKnownRequestError && codes.includes(error.code);
}

export async function createProductAction(
  _previousState: ProductFormState,
  formData: FormData,
): Promise<ProductFormState> {
  if (!(await isProductAdministrator())) {
    return { status: "error", message: "Solo el administrador puede registrar productos." };
  }

  // The displayed suggestion is only a convenience. Allocate again on the
  // server so simultaneous submissions cannot rely on a stale form value.
  const parsed = parseProductInput(formData, "");
  if (!parsed.data || !parsed.colors) {
    return { status: "error", message: parsed.error ?? "Revisa los datos ingresados." };
  }
  if (!(await prisma.categoriaProducto.findUnique({ where: { id: parsed.data.categoriaId }, select: { id: true } }))) {
    return { status: "error", message: "Selecciona una categoría válida." };
  }
  const image = parseProductImages(formData, parsed.colors);
  if (!image.data) return { status: "error", message: image.error ?? "Revisa la imagen seleccionada." };
  const hexes = parseColorHexes(formData);

  let codigo = "";
  let saved = false;
  for (let attempt = 0; attempt < 5 && !saved; attempt += 1) {
    codigo = await getNextProductCode();
    try {
      await prisma.producto.create({
        data: {
          ...parsed.data,
          ...image.data,
          codigo,
          colores: { create: parsed.colors.map((nombre, index) => ({ nombre, hex: hexes.get(nombre.toLocaleLowerCase()) ?? null, stock: index === 0 ? parsed.data!.stock : 0 })) },
        },
      });
      saved = true;
    } catch (error) {
      if (!isKnownDatabaseError(error, ["P2002"])) {
        return { status: "error", message: "No se pudo registrar el producto. Inténtalo nuevamente." };
      }
    }
  }
  if (!saved) {
    return { status: "error", message: "No se pudo asignar un código único. Inténtalo nuevamente." };
  }

  revalidatePath("/productos");
  return { status: "success", message: `Producto registrado correctamente con el código ${codigo}.` };
}

export async function updateProductAction(
  productId: string,
  _previousState: ProductFormState,
  formData: FormData,
): Promise<ProductFormState> {
  if (!(await isProductAdministrator())) {
    return { status: "error", message: "Solo el administrador puede editar productos." };
  }
  if (typeof productId !== "string" || !productId) {
    return { status: "error", message: "No se encontró el producto." };
  }

  const parsed = parseProductInput(formData);
  if (!parsed.data || !parsed.colors) {
    return { status: "error", message: parsed.error ?? "Revisa los datos ingresados." };
  }
  if (!(await prisma.categoriaProducto.findUnique({ where: { id: parsed.data.categoriaId }, select: { id: true } }))) {
    return { status: "error", message: "Selecciona una categoría válida." };
  }
  const image = parseProductImages(formData, parsed.colors);
  if (!image.data) return { status: "error", message: image.error ?? "Revisa la imagen seleccionada." };
  const input = parsed.data;
  const colors = parsed.colors;
  const hexes = parseColorHexes(formData);

  try {
    await prisma.$transaction(async (tx) => {
      const { stock: _ignoredStock, ...productData } = input;
      const productBeforeUpdate = await tx.producto.findUnique({ where: { id: productId }, select: { stock: true } });
      if (!productBeforeUpdate) throw new Error("No se encontró el producto que intentas actualizar.");
      await tx.producto.update({ where: { id: productId }, data: { ...productData, ...image.data } });
      const currentColors = await tx.productoColor.findMany({
        where: { productoId: productId },
        select: { id: true, nombre: true, stock: true },
      });
      const desiredNames = new Set(colors.map((color) => color.toLocaleLowerCase()));
      const removed = currentColors.filter((color) => !desiredNames.has(color.nombre.toLocaleLowerCase()));
      if (removed.some((color) => color.stock > 0)) {
        throw new Error("No se puede quitar un color que aún tiene existencias. Ajusta o vende su stock primero.");
      }
      const existingNames = new Set(currentColors.map((color) => color.nombre.toLocaleLowerCase()));
      const added = colors.filter((color) => !existingNames.has(color.toLocaleLowerCase()));

      if (removed.length > 0) {
        await tx.productoColor.deleteMany({ where: { id: { in: removed.map((color) => color.id) } } });
      }
      if (added.length > 0) {
        await tx.productoColor.createMany({
          data: added.map((nombre, index) => ({ productoId: productId, nombre, hex: hexes.get(nombre.toLocaleLowerCase()) ?? null, stock: currentColors.length === 0 && index === 0 ? productBeforeUpdate.stock : 0 })),
        });
      }
      for (const color of currentColors) {
        const key = color.nombre.toLocaleLowerCase();
        const hex = hexes.get(key);
        if (desiredNames.has(key) && hex) {
          await tx.productoColor.update({ where: { id: color.id }, data: { hex } });
        }
      }
    });
  } catch (error) {
    if (error instanceof Error && !(error instanceof Prisma.PrismaClientKnownRequestError)) {
      return { status: "error", message: error.message };
    }
    if (isKnownDatabaseError(error, ["P2002"])) {
      return { status: "error", message: "Ya existe otro producto con ese código." };
    }
    if (isKnownDatabaseError(error, ["P2025"])) {
      return { status: "error", message: "No se encontró el producto que intentas actualizar." };
    }
    if (isKnownDatabaseError(error, ["P2003", "P2014"])) {
      return {
        status: "error",
        message: "No se puede quitar ese color porque está relacionado con inventario o con operaciones registradas.",
      };
    }
    return { status: "error", message: "No se pudo actualizar el producto. Inténtalo nuevamente." };
  }

  revalidatePath("/productos");
  revalidatePath(`/productos/${productId}/editar`);
  return { status: "success", message: "Producto actualizado correctamente." };
}

export type DeleteProductResult = { ok: boolean; message: string };

export async function deleteProductAction(productId: string): Promise<DeleteProductResult> {
  if (!(await isProductAdministrator())) {
    return { ok: false, message: "Solo el administrador puede eliminar productos." };
  }
  if (typeof productId !== "string" || !productId) {
    return { ok: false, message: "No se encontró el producto." };
  }

  try {
    await prisma.producto.delete({ where: { id: productId } });
  } catch (error) {
    if (isKnownDatabaseError(error, ["P2025"])) {
      return { ok: false, message: "El producto ya no existe." };
    }
    if (isKnownDatabaseError(error, ["P2003", "P2014"])) {
      return {
        ok: false,
        message: "No se puede eliminar este producto porque está asociado a inventario, cotizaciones, pedidos o ventas.",
      };
    }
    return { ok: false, message: "No se pudo eliminar el producto. Inténtalo nuevamente." };
  }

  revalidatePath("/productos");
  return { ok: true, message: "Producto eliminado correctamente." };
}
