import { randomUUID } from "node:crypto";

/** Short internal reference with 48 bits of randomness. */
export function generateShortInternalCode(prefix: "VTA" | "PED") {
  return `${prefix}-${randomUUID().replaceAll("-", "").slice(0, 12).toUpperCase()}`;
}

export function generateSaleCode() {
  return generateShortInternalCode("VTA");
}
