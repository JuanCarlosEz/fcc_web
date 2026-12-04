"use server";

import { createHash } from "node:crypto";
import { auth } from "@/auth";

const uploadFolder = "muebleria/productos";

export type CloudinarySignatureResult =
  | { ok: true; cloudName: string; apiKey: string; timestamp: number; folder: string; signature: string }
  | { ok: false; message: string };

export async function createProductImageSignature(): Promise<CloudinarySignatureResult> {
  const session = await auth();
  if (!session?.user || !["ADMINISTRADOR", "VENDEDOR"].includes(session.user.role)) {
    return { ok: false, message: "Inicia sesión con una cuenta autorizada para cargar imágenes." };
  }

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) {
    return { ok: false, message: "Configura CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY y CLOUDINARY_API_SECRET en el archivo .env." };
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const parameters = `folder=${uploadFolder}&timestamp=${timestamp}`;
  const signature = createHash("sha1").update(`${parameters}${apiSecret}`).digest("hex");
  return { ok: true, cloudName, apiKey, timestamp, folder: uploadFolder, signature };
}
