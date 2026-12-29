import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ModulePage } from "@/components/module-page";
import { VendorCreateDialog } from "@/components/vendor-create-dialog";
import { UsersTable } from "@/components/users-table";
import { money } from "@/lib/caja-period";
import { ShieldCheck } from "lucide-react";
import { prisma } from "@/lib/prisma";

export const instant = false;

export default async function UsuariosPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== "ADMINISTRADOR") redirect("/inicio");

  const [users, salesTotals, quoteTotals, orderTotals] = await Promise.all([
    prisma.usuario.findMany({
      select: {
        id: true,
        nombre: true,
        apellidos: true,
        correo: true,
        rol: true,
        activo: true,
        ventas: {
          take: 8,
          orderBy: { creadoEn: "desc" },
          select: { id: true, codigo: true, creadoEn: true, total: true, cliente: { select: { nombreRazonSocial: true } } },
        },
        cotizaciones: {
          take: 8,
          orderBy: { creadoEn: "desc" },
          select: { id: true, codigo: true, creadoEn: true, total: true, cliente: { select: { nombreRazonSocial: true } } },
        },
        pedidos: {
          take: 8,
          orderBy: { creadoEn: "desc" },
          select: { id: true, codigo: true, creadoEn: true, precioAcordado: true, cliente: { select: { nombreRazonSocial: true } } },
        },
        clientesCreados: {
          take: 8,
          orderBy: { creadoEn: "desc" },
          select: { id: true, nombreRazonSocial: true, numeroDocumento: true, creadoEn: true },
        },
      },
      orderBy: [{ rol: "asc" }, { nombre: "asc" }, { apellidos: "asc" }],
    }),
    prisma.venta.groupBy({ by: ["vendedorId"], _count: { _all: true }, _sum: { total: true } }),
    prisma.cotizacion.groupBy({ by: ["vendedorId"], _count: { _all: true }, _sum: { total: true } }),
    prisma.pedido.groupBy({ by: ["vendedorId"], _count: { _all: true }, _sum: { precioAcordado: true } }),
  ]);

  const salesByUser = new Map(salesTotals.map((item) => [item.vendedorId, item]));
  const quotesByUser = new Map(quoteTotals.map((item) => [item.vendedorId, item]));
  const ordersByUser = new Map(orderTotals.map((item) => [item.vendedorId, item]));
  const dateTime = new Intl.DateTimeFormat("es-PE", { dateStyle: "short", timeStyle: "short", timeZone: "America/Lima" });
  const usersWithActivity = users.map((user) => {
    const { ventas, cotizaciones, pedidos, clientesCreados, ...userDetails } = user;
    const actions = [
      ...ventas.map((sale) => ({ id: `venta-${sale.id}`, tipo: "Venta", codigo: sale.codigo, cliente: sale.cliente.nombreRazonSocial, creadoEn: sale.creadoEn, importe: Number(sale.total) })),
      ...cotizaciones.map((quote) => ({ id: `cotizacion-${quote.id}`, tipo: "Cotización", codigo: quote.codigo, cliente: quote.cliente.nombreRazonSocial, creadoEn: quote.creadoEn, importe: Number(quote.total) })),
      ...pedidos.map((order) => ({ id: `pedido-${order.id}`, tipo: "Pedido", codigo: order.codigo, cliente: order.cliente.nombreRazonSocial, creadoEn: order.creadoEn, importe: Number(order.precioAcordado) })),
      ...clientesCreados.map((client) => ({ id: `cliente-${client.id}`, tipo: "Cliente registrado", codigo: client.numeroDocumento, cliente: client.nombreRazonSocial, creadoEn: client.creadoEn, importe: null })),
    ].sort((a, b) => b.creadoEn.getTime() - a.creadoEn.getTime()).slice(0, 8).map((action) => ({
      id: action.id,
      tipo: action.tipo,
      codigo: action.codigo,
      cliente: action.cliente,
      fecha: dateTime.format(action.creadoEn),
      importe: action.importe === null ? "" : money(action.importe),
    }));

    return {
      ...userDetails,
      activity: {
        salesCount: salesByUser.get(user.id)?._count._all ?? 0,
        salesAmount: money(Number(salesByUser.get(user.id)?._sum.total ?? 0)),
        quotesCount: quotesByUser.get(user.id)?._count._all ?? 0,
        quotesAmount: money(Number(quotesByUser.get(user.id)?._sum.total ?? 0)),
        ordersCount: ordersByUser.get(user.id)?._count._all ?? 0,
        ordersAmount: money(Number(ordersByUser.get(user.id)?._sum.precioAcordado ?? 0)),
        recent: actions,
      },
    };
  });

  return (
    <ModulePage
      title="Usuarios"
      activeHref="/usuarios"
      adminOnly
      hidePageHeading
    >
      <div className="grid min-w-0 gap-4">
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="flex items-start gap-3"><span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-sage/10 text-sage"><ShieldCheck className="size-5" aria-hidden="true" /></span><div><p className="m-0 text-[11px] font-bold uppercase tracking-[.16em] text-muted">Administración</p><h1 className="mb-1 mt-1 text-2xl font-semibold tracking-tight text-ink">Usuarios</h1><p className="m-0 text-sm text-muted">Gestiona accesos, roles, estado y actividad comercial.</p></div></div>
          <VendorCreateDialog />
        </header>
        <UsersTable users={usersWithActivity} currentUserId={session.user.id} />
      </div>
    </ModulePage>
  );
}
