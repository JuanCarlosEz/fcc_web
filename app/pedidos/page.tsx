import { redirect } from "next/navigation";
import { connection } from "next/server";
import { auth } from "@/auth";
import { ModulePage } from "@/components/module-page";
import { PedidosTable } from "@/components/pedidos-table";
import { OrderDueCalendar } from "@/components/order-due-calendar";
import { PedidoCreateDialog } from "@/components/pedido-create-dialog";
import { prisma } from "@/lib/prisma";
import { EstadoPedido, Prisma } from "@/src/generated/prisma/client";
import { Plus } from "lucide-react";

export const instant = false;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const one = (value: string | string[] | undefined) => typeof value === "string" ? value.trim() : "";
function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export default async function PedidosPage({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (!["ADMINISTRADOR", "VENDEDOR"].includes(session.user.role)) redirect("/inicio");

  const query = await searchParams;
  const search = one(query.buscar).slice(0, 120);
  const rawStatus = one(query.estado);
  const estado = Object.values(EstadoPedido).includes(rawStatus as EstadoPedido) ? rawStatus as EstadoPedido : "";
  const rawDesde = one(query.entregaDesde);
  const rawHasta = one(query.entregaHasta);
  const entregaDesde = validDate(rawDesde) ? rawDesde : "";
  const entregaHasta = validDate(rawHasta) && (!entregaDesde || rawHasta >= entregaDesde) ? rawHasta : "";
  const where: Prisma.PedidoWhereInput = {
    ...(search ? { OR: [
      { cliente: { is: { nombreRazonSocial: { contains: search, mode: "insensitive" } } } },
      { tipoMueble: { contains: search, mode: "insensitive" } },
      { muebles: { some: { nombre: { contains: search, mode: "insensitive" } } } },
    ] } : {}),
    ...(estado ? { estado: estado as EstadoPedido } : {}),
    ...(entregaDesde || entregaHasta ? { fechaEntrega: {
      ...(entregaDesde ? { gte: new Date(`${entregaDesde}T00:00:00.000Z`) } : {}),
      ...(entregaHasta ? { lte: new Date(`${entregaHasta}T00:00:00.000Z`) } : {}),
    } } : {}),
  };

  const [orders, proveedores, calendarOrders, clients] = await Promise.all([
    prisma.pedido.findMany({
      where,
      orderBy: [{ estado: "asc" }, { fechaEntrega: "asc" }, { creadoEn: "desc" }],
      select: {
        id: true,
        codigo: true,
        creadoEn: true,
        tipoMueble: true,
        especificaciones: true,
        imagenReferenciaUrl: true,
        muebles: { select: { id: true, nombre: true, especificaciones: true, imagenReferenciaUrl: true, precioAcordado: true } },
        estado: true,
        precioAcordado: true,
        anticipo: true,
        saldoPendiente: true,
        fechaEntrega: true,
        fechaEntregaReal: true,
        proveedorId: true,
        cliente: { select: { nombreRazonSocial: true, tipoDocumento: true, numeroDocumento: true, telefono: true } },
        vendedor: { select: { nombre: true, apellidos: true } },
        proveedor: { select: { id: true, nombreRazonSocial: true, telefono: true, personaContacto: true } },
        venta: { select: { id: true } },
      },
    }),
    prisma.proveedor.findMany({ where: { activo: true }, select: { id: true, nombreRazonSocial: true }, orderBy: { nombreRazonSocial: "asc" } }),
    prisma.pedido.findMany({
      where: { estado: { not: EstadoPedido.ENTREGADO } },
      orderBy: [{ fechaEntrega: "asc" }, { creadoEn: "desc" }],
      select: { id: true, codigo: true, tipoMueble: true, estado: true, fechaEntrega: true, cliente: { select: { nombreRazonSocial: true } } },
    }),
    prisma.cliente.findMany({ orderBy: { nombreRazonSocial: "asc" }, select: { id: true, nombreRazonSocial: true, tipoDocumento: true, numeroDocumento: true } }),
  ]);
  const todayParts = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const today = `${todayParts.find((part) => part.type === "year")?.value}-${todayParts.find((part) => part.type === "month")?.value}-${todayParts.find((part) => part.type === "day")?.value}`;

  return (
    <ModulePage
      title="Gestión de pedidos"
      activeHref="/pedidos"
      toolbar={<div className="flex flex-wrap items-center gap-2"><OrderDueCalendar today={today} orders={calendarOrders.map((order) => ({ ...order, fechaEntrega: order.fechaEntrega.toISOString().slice(0, 10) }))} /><PedidoCreateDialog clients={clients} triggerContent={<><Plus className="size-4" strokeWidth={2} aria-hidden="true" /> Registrar pedido</>} /></div>}
    >
      <PedidosTable filters={{ buscar: search, estado, entregaDesde, entregaHasta }} proveedores={proveedores} orders={orders.map((order) => ({
        ...order,
        creadoEn: order.creadoEn.toISOString(),
        muebles: order.muebles.map((item) => ({ ...item, precioAcordado: item.precioAcordado.toFixed(2) })),
        precioAcordado: order.precioAcordado.toFixed(2),
        anticipo: order.anticipo.toFixed(2),
        saldoPendiente: order.saldoPendiente.toFixed(2),
        fechaEntrega: order.fechaEntrega.toISOString().slice(0, 10),
        fechaEntregaReal: order.fechaEntregaReal?.toISOString() ?? null,
        cliente: order.cliente,
        vendedor: `${order.vendedor.nombre} ${order.vendedor.apellidos}`.trim(),
        ventaId: order.venta?.id ?? null,
      }))} />
    </ModulePage>
  );
}
