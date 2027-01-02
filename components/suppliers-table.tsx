"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteProveedorAction } from "@/app/proveedores/actions";
import { ActionDialog } from "@/components/action-dialog";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { useToast } from "@/components/toast-provider";
import { SupplierForm, type ProductOption, type SupplierFormValues } from "@/components/supplier-form";
import { SupplierExpenseDialog } from "@/components/supplier-expense-dialog";
import { ChevronDown, CircleDot, Package, Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { TablePagination } from "@/components/table-pagination";

type SupplierRow = SupplierFormValues & {
  activo: boolean;
  personaContacto: string | null;
  correo: string | null;
  direccion: string | null;
  productos: { id: string; codigo: string; nombre: string }[];
};
type SupplierPayment = { id: string; proveedor: string; concepto: string; importe: string; fecha: string; usuario: string };

export function SuppliersTable({ suppliers, products, today, payments }: { suppliers: SupplierRow[]; products: ProductOption[]; today: string; payments: SupplierPayment[] }) {
  const router = useRouter();
  const pushToast = useToast();
  const [selectedSupplier, setSelectedSupplier] = useState<SupplierRow | null>(null);
  const [isEditingSupplier, setIsEditingSupplier] = useState(false);
  const [supplierToDelete, setSupplierToDelete] = useState<SupplierRow | null>(null);
  const [nameFilter, setNameFilter] = useState("");
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("");
  const [productFilter, setProductFilter] = useState("");
  const query = nameFilter.trim().toLocaleLowerCase("es");
  const filteredSuppliers = suppliers.filter((supplier) =>
    [supplier.nombreRazonSocial, supplier.personaContacto, supplier.telefono, supplier.correo].some((value) => value?.toLocaleLowerCase("es").includes(query)) &&
        (!statusFilter || (statusFilter === "con") === payments.some((payment) => payment.proveedor === supplier.nombreRazonSocial)) &&
    (!productFilter || supplier.productos.some((product) => product.id === productFilter)));
  const hasFilters = Boolean(query || statusFilter || productFilter);
  const iconLeft = "pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8b9298]";
  const iconRight = "pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-[#8b9298]";
  const iconPad = { paddingLeft: "2.25rem", paddingRight: "2.25rem" };
  const current = Math.min(page, Math.max(1, Math.ceil(filteredSuppliers.length / 10)));
  const visible = filteredSuppliers.slice((current - 1) * 10, current * 10);
  const th = "px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[.08em] text-muted";

  function deleteSupplier() {
    if (!supplierToDelete) return;
    const current = supplierToDelete;
    setPendingId(current.id);
    startTransition(async () => {
      const result = await deleteProveedorAction(current.id);
      setPendingId(null);
      pushToast(result.ok ? "success" : "error", result.message);
      if (result.ok) {
        setSupplierToDelete(null);
        router.refresh();
      }
    });
  }

  return (
    <div className="grid min-w-0 gap-2">
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center" role="search" aria-label="Filtrar proveedores">
        <div className="relative min-w-0 flex-1">
          <label className="sr-only" htmlFor="proveedores-buscar">Buscar proveedor</label>
          <Search className={iconLeft} strokeWidth={1.75} aria-hidden="true" />
          <Input id="proveedores-buscar" style={{ paddingLeft: "2.25rem" }} type="search" value={nameFilter} onChange={(event) => { setNameFilter(event.target.value); setPage(1); }} placeholder="Buscar por nombre, contacto, teléfono o correo…" />
        </div>
        <div className="relative lg:w-48">
          <label className="sr-only" htmlFor="proveedores-estado">Estado</label>
          <CircleDot className={iconLeft} strokeWidth={1.75} aria-hidden="true" />
          <Select id="proveedores-estado" style={iconPad} value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}>
            <option value="">Con y sin pagos</option>
            <option value="con">Con pagos</option>
            <option value="sin">Sin pagos</option>
          </Select>
          <ChevronDown className={iconRight} strokeWidth={1.75} aria-hidden="true" />
        </div>
        <div className="relative lg:w-56">
          <label className="sr-only" htmlFor="proveedores-producto">Producto que suministra</label>
          <Package className={iconLeft} strokeWidth={1.75} aria-hidden="true" />
          <Select id="proveedores-producto" style={iconPad} value={productFilter} onChange={(event) => { setProductFilter(event.target.value); setPage(1); }}>
            <option value="">Todos los productos</option>
            {products.map((product) => <option key={product.id} value={product.id}>{product.nombre}</option>)}
          </Select>
          <ChevronDown className={iconRight} strokeWidth={1.75} aria-hidden="true" />
        </div>
        {hasFilters && <button className="inline-flex h-10 shrink-0 items-center justify-center gap-1 rounded-lg border-0 bg-transparent px-2.5 text-xs font-semibold text-sage hover:bg-sage/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage" type="button" onClick={() => { setNameFilter(""); setStatusFilter(""); setProductFilter(""); setPage(1); }}><X className="size-3.5" aria-hidden="true" /> Limpiar</button>}
        <span className="shrink-0 px-1 text-xs font-medium tabular-nums text-muted" role="status">{filteredSuppliers.length} {filteredSuppliers.length === 1 ? "proveedor" : "proveedores"}</span>
      </div>

      {!filteredSuppliers.length ? (
        <div className="rounded-card border border-dashed border-line bg-white px-5 py-8 text-center text-sm font-semibold text-ink">{suppliers.length ? "No se encontraron proveedores" : "Aún no hay proveedores"}</div>
      ) : (
        <div className="overflow-hidden rounded-card border border-line bg-white shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left">
              <thead><tr className="border-b border-line bg-[#f8f9fa]"><th className={th}>Proveedor</th><th className={th}>Teléfono</th><th className={th}>Correo / dirección</th><th className={th}>Productos</th><th className={th}>Pago</th></tr></thead>
              <tbody>{visible.map((supplier) => (
                <tr className="cursor-pointer border-b border-line/70 text-[13px] text-ink/80 last:border-0 hover:bg-[#f8f9fa] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sage" key={supplier.id} onClick={() => { setIsEditingSupplier(false); setSelectedSupplier(supplier); }} onKeyDown={(event) => { if (event.target instanceof HTMLElement && event.target.closest("button, [data-stop-row-events]")) return; if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setIsEditingSupplier(false); setSelectedSupplier(supplier); } }} tabIndex={0} aria-label={`Ver detalle de ${supplier.nombreRazonSocial}`}>
                  <td className="px-4 py-2.5 align-middle">
                    <div className="flex items-center gap-3">
                      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#e6eef2] text-xs font-semibold text-sage" aria-hidden="true">{supplier.nombreRazonSocial.trim().charAt(0).toUpperCase()}</span>
                      <div className="min-w-0">
                        <p className="m-0 font-semibold text-ink">{supplier.nombreRazonSocial}</p>
                        {supplier.personaContacto && <p className="m-0 text-xs text-muted">{supplier.personaContacto}</p>}
                      </div>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 align-middle text-xs tabular-nums">{supplier.telefono}</td>
                  <td className="max-w-56 break-words px-4 py-2.5 align-middle text-xs">{supplier.correo ?? "—"}{supplier.direccion && <span className="block text-muted">{supplier.direccion}</span>}</td>
                  <td className="px-4 py-2.5 align-middle">
                    {supplier.productos.length ? (
                      <div className="flex flex-wrap gap-1" title={supplier.productos.map((item) => `${item.nombre} (${item.codigo})`).join(", ")}>
                        {supplier.productos.slice(0, 2).map((item) => <span className="rounded-md bg-[#e8eed6] px-2 py-1 text-xs text-[#4f5c24]" key={item.id}>{item.nombre}</span>)}
                        {supplier.productos.length > 2 && <span className="rounded-md bg-[#f3f4f6] px-2 py-1 text-xs text-muted">+{supplier.productos.length - 2}</span>}
                      </div>
                    ) : <span className="text-xs text-muted">—</span>}
                  </td>
                  <td className="px-4 py-2.5 align-middle"><SupplierExpenseDialog supplier={supplier} today={today} active={supplier.activo} /></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
          <TablePagination page={current} total={filteredSuppliers.length} pageSize={10} onChange={setPage} />
        </div>
      )}
      <ActionDialog
        open={Boolean(selectedSupplier)}
        onOpenChange={(open) => { if (!open) { setSelectedSupplier(null); setIsEditingSupplier(false); } }}
        eyebrow="Ficha del proveedor"
        title={isEditingSupplier ? "Editar proveedor" : selectedSupplier?.nombreRazonSocial ?? "Detalle del proveedor"}
        description={isEditingSupplier ? "Actualiza los datos y guarda los cambios del proveedor." : "Información de contacto y productos que suministra."}
        headerAction={(dialogActions) => selectedSupplier && !isEditingSupplier && <details className="group relative" onClick={(event) => {
          const target = event.target;
          if (target instanceof Element && target.closest('[role="menuitem"], button')) event.currentTarget.open = false;
        }}>
          <summary className="grid size-9 cursor-pointer list-none place-items-center rounded-lg border border-stone-200 bg-white text-xl text-stone-600 transition hover:bg-stone-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage" aria-label="Más acciones del proveedor" title="Más acciones"><span aria-hidden="true">⋮</span></summary>
          <div className="absolute right-0 top-11 z-30 grid min-w-36 gap-1 rounded-lg border border-stone-200 bg-white p-1.5 shadow-xl" role="menu">
            <button className="inline-flex min-h-9 items-center rounded-md px-3 text-left text-sm text-stone-700 transition hover:bg-stone-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage" type="button" role="menuitem" onClick={() => setIsEditingSupplier(true)}>Editar</button>
            <button className="inline-flex min-h-9 items-center rounded-md px-3 text-left text-sm text-red-700 transition hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-300 disabled:opacity-50" type="button" role="menuitem" disabled={pending} onClick={() => { dialogActions.close(); setSupplierToDelete(selectedSupplier); }}>{pending && pendingId === selectedSupplier.id ? "Eliminando…" : "Eliminar"}</button>
          </div>
        </details>}
      >
        {() => selectedSupplier && (isEditingSupplier
          ? <SupplierForm key={`edit-${selectedSupplier.id}`} products={products} supplier={selectedSupplier} onSuccess={(message) => { setSelectedSupplier(null); setIsEditingSupplier(false); pushToast("success", message); router.refresh(); }} onCancel={() => setIsEditingSupplier(false)} />
          : <SupplierDetails supplier={selectedSupplier} payments={payments.filter((payment) => payment.proveedor === selectedSupplier.nombreRazonSocial)} />)}
      </ActionDialog>
      <ConfirmDialog
        open={Boolean(supplierToDelete)}
        title="Eliminar proveedor"
        description={supplierToDelete ? `¿Deseas eliminar a ${supplierToDelete.nombreRazonSocial}? Si tiene movimientos de inventario o pedidos asociados, se conservará y el sistema te indicará el motivo.` : "Confirma la eliminación del proveedor."}
        confirmLabel="Aceptar"
        pending={pending}
        onCancel={() => setSupplierToDelete(null)}
        onConfirm={deleteSupplier}
      />
    </div>
  );
}

function SupplierDetails({ supplier, payments }: { supplier: SupplierRow; payments: SupplierPayment[] }) {
  const heading = "m-0 text-[11px] font-semibold uppercase tracking-[.08em] text-muted";
  const facts = [["Contacto", supplier.personaContacto], ["Teléfono", supplier.telefono], ["Correo", supplier.correo], ["Dirección", supplier.direccion]];

  return (
    <div className="grid gap-2">
      <dl className="m-0 grid grid-cols-2 gap-3 rounded-lg bg-[#f8f9fa] p-3">
        {facts.map(([label, value]) => <div className="min-w-0" key={label}><dt className={heading}>{label}</dt><dd className="m-0 break-words text-[13px] font-semibold text-ink">{value || "—"}</dd></div>)}
      </dl>
      {supplier.productos.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {supplier.productos.map((item) => <span className="rounded-md bg-[#e8eed6] px-2 py-1 text-xs text-[#4f5c24]" key={item.id}>{item.nombre} · {item.codigo}</span>)}
        </div>
      )}
      {payments.length ? (
        <div className="max-h-64 overflow-auto rounded-lg border border-line">
          <table className="w-full min-w-[520px] border-collapse text-left text-xs">
            <thead className="sticky top-0"><tr className="bg-[#f8f9fa]"><th className="px-3 py-2">Fecha</th><th className="px-3 py-2">Concepto</th><th className="px-3 py-2">Importe</th><th className="px-3 py-2">Registró</th></tr></thead>
            <tbody>{payments.map((payment) => <tr className="border-t border-line" key={payment.id}><td className="whitespace-nowrap px-3 py-2">{new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeZone: "America/Lima" }).format(new Date(`${payment.fecha}T12:00:00Z`))}</td><td className="px-3 py-2">{payment.concepto}</td><td className="whitespace-nowrap px-3 py-2 font-semibold text-mahogany">S/ {payment.importe}</td><td className="px-3 py-2">{payment.usuario}</td></tr>)}</tbody>
          </table>
        </div>
      ) : <p className="m-0 text-xs text-muted">Sin pagos registrados.</p>}
    </div>
  );
}
