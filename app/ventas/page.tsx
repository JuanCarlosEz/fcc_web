import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { auth } from "@/auth";
import { ModulePage } from "@/components/module-page";
import { SalesTable } from "@/components/sales-table";
import { SaleCreateDialog } from "@/components/transaction-create-dialogs";
import { prisma } from "@/lib/prisma";
import { limaToday } from "@/lib/caja-period";
import type { Prisma } from "@/src/generated/prisma/client";
import { Plus } from "lucide-react";

export const instant = false;

type SearchParams = Promise<{ cliente?: string | string[]; desde?: string | string[]; hasta?: string | string[]; periodo?: string | string[] }>;

function single(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00-05:00`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? null : date;
}

function daysAgo(value: string, days: number) {
  const date = new Date(`${value}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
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
  const isVendor = session.user.role === "VENDEDOR";
  const cliente = single(params.cliente).slice(0, 120);
  let desde = single(params.desde);
  let hasta = single(params.hasta);
  const selectedPeriod = single(params.periodo);
  const hasExplicitDate = Boolean(validDate(desde) || validDate(hasta));
  let activePeriod = "";
  if (!hasExplicitDate && selectedPeriod === "hoy") {
    desde = limaToday();
    hasta = desde;
    activePeriod = "hoy";
  } else if (!hasExplicitDate && ["7dias", "15dias", "30dias"].includes(selectedPeriod)) {
    const days = Number.parseInt(selectedPeriod, 10);
    hasta = limaToday();
    desde = daysAgo(hasta, days - 1);
    activePeriod = selectedPeriod;
  } else if (!hasExplicitDate && selectedPeriod === "siempre") {
    desde = "";
    hasta = "";
    activePeriod = "siempre";
  }
  if (isVendor && !validDate(desde) && !validDate(hasta) && activePeriod !== "siempre") {
    desde = limaToday();
    hasta = desde;
  }
  const effectiveStartDate = validDate(desde);
  const effectiveEndDate = validDate(hasta);
  const where: Prisma.VentaWhereInput = isVendor ? { vendedorId: session.user.id } : {};
  if (cliente) where.cliente = { nombreRazonSocial: { contains: cliente, mode: "insensitive" } };
  if (effectiveStartDate || effectiveEndDate) {
    const createdAt: { gte?: Date; lt?: Date } = {};
    if (effectiveStartDate) createdAt.gte = effectiveStartDate;
    if (effectiveEndDate) {
      const endExclusive = new Date(effectiveEndDate);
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
      title="Gestión de ventas"
      activeHref="/ventas"
      toolbar={<SaleCreateDialog clients={clients} products={products.map((product) => ({ ...product, precio: product.precio.toFixed(2) }))} triggerContent={<><Plus className="size-4" strokeWidth={2} aria-hidden="true" /> Registrar venta</>} />}
    >
      <SalesTable isAdmin={session.user.role === "ADMINISTRADOR"} filters={{ cliente, desde: effectiveStartDate ? desde : "", hasta: effectiveEndDate ? hasta : "", periodo: activePeriod }} sales={ventas.map((venta) => ({
        ...venta,
        total: venta.total.toFixed(2),
        creadoEn: venta.creadoEn.toISOString(),
        fechaDisplay: new Intl.DateTimeFormat("es-PE", { dateStyle: "short", timeStyle: "short", timeZone: "America/Lima" }).format(venta.creadoEn).replace(/[\u00a0\u202f]/g, " "),
        vendedor: `${venta.vendedor.nombre} ${venta.vendedor.apellidos}`.trim(),
      }))} />
    </ModulePage>
  );
}
