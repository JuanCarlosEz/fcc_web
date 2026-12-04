import "server-only";
import { prisma } from "@/lib/prisma";

/** Builds the next sequential product code (PRO-0001, PRO-0002, ...). */
export async function getNextProductCode(): Promise<string> {
  const products = await prisma.producto.findMany({
    where: { codigo: { startsWith: "PRO-" } },
    select: { codigo: true },
  });

  let highest = 0;
  for (const { codigo } of products) {
    const match = /^PRO-(\d+)$/i.exec(codigo);
    if (!match) continue;
    const sequence = Number(match[1]);
    if (Number.isSafeInteger(sequence)) highest = Math.max(highest, sequence);
  }

  return `PRO-${String(highest + 1).padStart(4, "0")}`;
}
