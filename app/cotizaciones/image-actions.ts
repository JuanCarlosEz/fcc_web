"use server";

import { createHash } from "node:crypto";
import { auth } from "@/auth";

const uploadFolder = "muebleria/cotizaciones";

export type QuoteImageSignature =
  | { ok: true; cloudName: string; apiKey: string; timestamp: number; folder: string; signature: string }
  | { ok: false; message: string };

export async function createCotizacionImageSignature(): Promise<QuoteImageSignature> {
  const session = await auth();
  if (!session?.user || !["ADMINISTRADOR", "VENDEDOR"].includes(session.user.role)) {
    return { ok: false, message: "Inicia sesión con una cuenta autorizada para cargar imágenes." };
  }
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) {
    return { ok: false, message: "Configura las variables de Cloudinary en .env para cargar una imagen." };
  }
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = createHash("sha1").update(`folder=${uploadFolder}&timestamp=${timestamp}${apiSecret}`).digest("hex");
  return { ok: true, cloudName, apiKey, timestamp, folder: uploadFolder, signature };
}
