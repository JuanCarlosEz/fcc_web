export type ReceiptCompanyInfo = {
  nombre: string;
  ruc: string;
  direccion: string;
  ubicacion: string;
};

export function getReceiptCompanyInfo(): ReceiptCompanyInfo {
  return {
    nombre: process.env.BUSINESS_NAME?.trim() || "Mueblería",
    ruc: process.env.BUSINESS_RUC?.trim() || "",
    direccion: process.env.BUSINESS_ADDRESS?.trim() || "",
    ubicacion: process.env.BUSINESS_LOCATION?.trim() || "",
  };
}
