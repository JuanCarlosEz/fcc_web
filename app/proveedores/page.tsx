import { redirect } from "next/navigation";
import { connection } from "next/server";
import { auth } from "@/auth";
import { SupplierCreateDialog } from "@/components/supplier-create-dialog";
import { SuppliersTable } from "@/components/suppliers-table";
import { ModulePage } from "@/components/module-page";
import { prisma } from "@/lib/prisma";
import { ToastNotice } from "@/components/toast-provider";
import { limaToday } from "@/lib/caja-period";
import { Building2, PackageCheck } from "lucide-react";

export const instant = false;

export default async function ProveedoresPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await connection();
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== "ADMINISTRADOR") redirect("/inicio");
  const query = await searchParams;
  const [suppliers, products, expenses] = await Promise.all([
    prisma.proveedor.findMany({ include: { productos: { include: { producto: { select: { codigo: true, nombre: true } } } } }, orderBy: { nombreRazonSocial: "asc" } }),
    prisma.producto.findMany({ select: { id: true, codigo: true, nombre: true }, orderBy: { nombre: "asc" } }),
    prisma.egresoCaja.findMany({ orderBy: [{ fecha: "desc" }, { creadoEn: "desc" }], select: { id: true, proveedor: true, concepto: true, importe: true, fecha: true, usuario: { select: { nombre: true, apellidos: true } } } }),
  ]);
  return (
    <ModulePage title="Proveedores" activeHref="/proveedores" hidePageHeading>
      <div className="grid min-w-0 gap-4">
        {query.registrado === "si" && <ToastNotice kind="success" message="Proveedor registrado correctamente." eventKey="proveedor-registrado" />}
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="flex items-start gap-3"><span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-sage/10 text-sage"><Building2 className="size-5" aria-hidden="true" /></span><div><p className="m-0 text-[11px] font-bold uppercase tracking-[.16em] text-muted">Administración</p><h1 className="mb-1 mt-1 text-2xl font-semibold tracking-tight text-ink">Proveedores</h1><p className="m-0 text-sm text-muted">Gestiona contactos, productos suministrados y pagos.</p></div></div>
          <SupplierCreateDialog products={products} />
        </header>
        <div className="flex items-center gap-2 text-sm text-muted"><PackageCheck className="size-4 text-sage" aria-hidden="true" /><span><strong className="text-ink">{suppliers.length}</strong> proveedores registrados</span></div>
        <section className="overflow-hidden rounded-[14px] border border-line bg-ivory shadow-[0_1px_2px_rgba(43,31,22,.04),0_6px_20px_rgba(43,31,22,.05)]">
          <SuppliersTable
            suppliers={suppliers.map((supplier) => ({
              id: supplier.id,
              activo: supplier.activo,
              nombreRazonSocial: supplier.nombreRazonSocial,
              personaContacto: supplier.personaContacto,
              telefono: supplier.telefono,
              correo: supplier.correo,
              direccion: supplier.direccion,
              productoIds: supplier.productos.map((item) => item.productoId),
              productos: supplier.productos.map((item) => ({ id: item.productoId, codigo: item.producto.codigo, nombre: item.producto.nombre })),
            }))}
            products={products}
            today={limaToday()}
            payments={expenses.map((expense) => ({ ...expense, importe: expense.importe.toFixed(2), fecha: expense.fecha.toISOString().slice(0, 10), usuario: `${expense.usuario.nombre} ${expense.usuario.apellidos}`.trim() }))}
          />
        </section>
      </div>
    </ModulePage>
  );
}
