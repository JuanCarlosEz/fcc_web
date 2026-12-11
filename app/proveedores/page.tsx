import { redirect } from "next/navigation";
import { connection } from "next/server";
import { auth } from "@/auth";
import { SupplierCreateDialog } from "@/components/supplier-create-dialog";
import { SuppliersTable } from "@/components/suppliers-table";
import { ModulePage } from "@/components/module-page";
import { prisma } from "@/lib/prisma";
import { ToastNotice } from "@/components/toast-provider";
import { limaToday } from "@/lib/caja-period";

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
    <ModulePage title="Proveedores" activeHref="/proveedores" subtitle="Registra y consulta proveedores, sus datos de contacto y los productos que suministran." toolbar={<SupplierCreateDialog products={products} />}>
      <div className="grid min-w-0 gap-4">
        {query.registrado === "si" && <ToastNotice kind="success" message="Proveedor registrado correctamente." eventKey="proveedor-registrado" />}
        <section className="overflow-hidden rounded-xl border border-stone-200 bg-ivory shadow-sm"><header className="flex items-center justify-between gap-3 border-b border-stone-200 px-5 py-4"><h2 className="m-0 text-base font-semibold text-ink">Proveedores registrados <span className="ml-2 inline-flex min-w-7 justify-center rounded-full bg-sage/10 px-2 py-1 text-xs font-bold text-sage">{suppliers.length}</span></h2></header>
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
