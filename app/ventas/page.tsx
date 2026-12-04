import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { auth } from "@/auth";
import { ModulePage } from "@/components/module-page";
import { SalesTable } from "@/components/sales-table";
import { SaleCreateDialog } from "@/components/transaction-create-dialogs";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/src/generated/prisma/client";

export const instant = false;

type SearchParams = Promise<{ cliente?: string | string[]; desde?: string | string[]; hasta?: string | string[] }>;

function single(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00-05:00`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? null : date;
}

export default function VentasPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<div className="grid min-h-60 place-items-center p-6 text-sm text-muted" role="status">Cargando ventas…</div>}>
      <VentasPageContent searchParams={searchParams} />
    </Suspense>
  );
}

async function VentasPageContent({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (!["ADMINISTRADOR", "VENDEDOR"].includes(session.user.role)) redirect("/inicio");

  const params = await searchParams;
  const cliente = single(params.cliente).slice(0, 120);
  const desde = single(params.desde);
  const hasta = single(params.hasta);
  const startDate = validDate(desde);
  const endDate = validDate(hasta);
  const where: Prisma.VentaWhereInput = {};
  if (cliente) where.cliente = { nombreRazonSocial: { contains: cliente, mode: "insensitive" } };
  if (startDate || endDate) {
    const createdAt: { gte?: Date; lt?: Date } = {};
    if (startDate) createdAt.gte = startDate;
    if (endDate) {
      const endExclusive = new Date(endDate);
      endExclusive.setUTCDate(endExclusive.getUTCDate() + 1);
      createdAt.lt = endExclusive;
    }
    where.creadoEn = createdAt;
  }

  const [ventas, clients, products] = await Promise.all([
    prisma.venta.findMany({
      where,
      orderBy: { creadoEn: "desc" },
      select: {
        id: true,
        codigo: true,
        tipoComprobante: true,
        total: true,
        creadoEn: true,
        cliente: { select: { nombreRazonSocial: true } },
        vendedor: { select: { nombre: true, apellidos: true } },
      },
    }),
    prisma.cliente.findMany({
      orderBy: { nombreRazonSocial: "asc" },
      select: { id: true, nombreRazonSocial: true, tipoDocumento: true, numeroDocumento: true },
    }),
    prisma.producto.findMany({
      where: { stock: { gt: 0 } },
      orderBy: { nombre: "asc" },
      select: { id: true, codigo: true, nombre: true, precio: true, stock: true, colores: { select: { id: true, nombre: true, stock: true }, orderBy: { nombre: "asc" } } },
    }),
  ]);

  return (
    <ModulePage
      title="Ventas"
      activeHref="/ventas"
      subtitle="Registra ventas, valida existencias y consulta sus comprobantes."
      toolbar={<SaleCreateDialog clients={clients} products={products.map((product) => ({ ...product, precio: product.precio.toFixed(2) }))} />}
    >
      <SalesTable filters={{ cliente, desde: startDate ? desde : "", hasta: endDate ? hasta : "" }} sales={ventas.map((venta) => ({
        ...venta,
        total: venta.total.toFixed(2),
        creadoEn: venta.creadoEn.toISOString(),
        fechaDisplay: new Intl.DateTimeFormat("es-PE", { dateStyle: "short", timeStyle: "short", timeZone: "America/Lima" }).format(venta.creadoEn).replace(/[\u00a0\u202f]/g, " "),
        vendedor: `${venta.vendedor.nombre} ${venta.vendedor.apellidos}`.trim(),
      }))} />
    </ModulePage>
  );
}
