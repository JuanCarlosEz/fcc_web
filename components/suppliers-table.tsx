"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteProveedorAction } from "@/app/proveedores/actions";
import { ActionDialog } from "@/components/action-dialog";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { useToast } from "@/components/toast-provider";
import { SupplierForm, type ProductOption, type SupplierFormValues } from "@/components/supplier-form";
import { SupplierExpenseDialog } from "@/components/supplier-expense-dialog";
import { Search } from "lucide-react";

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
  const filteredSuppliers = suppliers.filter((supplier) => supplier.nombreRazonSocial.toLocaleLowerCase("es").includes(nameFilter.trim().toLocaleLowerCase("es")));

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
    <div className="grid min-w-0 gap-4 p-4 sm:p-5">
      <div className="grid gap-3 rounded-xl border border-line bg-white p-3 sm:grid-cols-[minmax(240px,1fr)_auto] sm:items-end sm:p-4">
        <label className="grid min-w-0 gap-1.5 text-xs font-semibold text-ink">Buscar proveedor<span className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" /><input className="h-10 w-full min-w-0 rounded-lg border border-line bg-[#fbfcfb] pl-9 pr-3 text-sm font-normal text-ink outline-none transition focus:border-sage focus:bg-white focus:ring-2 focus:ring-sage/15" type="search" value={nameFilter} onChange={(event) => setNameFilter(event.target.value)} placeholder="Nombre o razón social" /></span></label>
        <p className="m-0 pb-2 text-xs text-muted" aria-live="polite">{filteredSuppliers.length} de {suppliers.length} proveedores</p>
      </div>
      {!suppliers.length ? <div className="rounded-xl border border-dashed border-stone-300 bg-white p-8 text-center"><strong className="text-sm font-semibold text-ink">Aún no hay proveedores.</strong><p className="mb-0 mt-2 text-sm text-muted">Registra aquí los proveedores que abastecen tus muebles y materiales.</p></div> : !filteredSuppliers.length ? <div className="rounded-xl border border-dashed border-stone-300 bg-white p-8 text-center"><strong className="text-sm font-semibold text-ink">No se encontraron proveedores.</strong><p className="mb-0 mt-2 text-sm text-muted">Prueba con otro nombre o razón social.</p></div> : <div className="overflow-x-auto">
      <table className="w-full min-w-[780px] border-collapse text-left">
        <thead><tr className="border-b border-line bg-[#f8f9f7] text-[10px] uppercase tracking-[.12em] text-muted"><th className="px-4 py-3">Proveedor</th><th className="px-4 py-3">Contacto</th><th className="px-4 py-3">Teléfono</th><th className="px-4 py-3">Correo / dirección</th><th className="px-4 py-3">Productos suministrados</th><th className="px-4 py-3">Pago</th></tr></thead>
        <tbody>{filteredSuppliers.map((supplier) => (
          <tr className="cursor-pointer border-b border-line/70 align-top text-sm text-ink last:border-0 transition-colors hover:bg-sage/[.045] focus:bg-sage/[.045] focus:outline-none" key={supplier.id} onClick={() => { setIsEditingSupplier(false); setSelectedSupplier(supplier); }} onKeyDown={(event) => { if (event.target instanceof HTMLElement && event.target.closest("button, [data-stop-row-events]")) return; if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setIsEditingSupplier(false); setSelectedSupplier(supplier); } }} tabIndex={0} aria-label={`Ver detalle de ${supplier.nombreRazonSocial}`}>
            <td className="px-4 py-3" data-label="Proveedor"><strong className="font-semibold text-ink">{supplier.nombreRazonSocial}</strong>{supplier.personaContacto && <small className="mt-1 block text-xs text-muted">{supplier.personaContacto}</small>}</td>
            <td className="px-4 py-3" data-label="Contacto">{supplier.personaContacto ?? "—"}</td>
            <td className="whitespace-nowrap px-4 py-3" data-label="Teléfono">{supplier.telefono}</td>
            <td className="max-w-52 break-words px-4 py-3" data-label="Correo / dirección">{supplier.correo ?? "—"}<small className="mt-1 block text-xs text-muted">{supplier.direccion ?? ""}</small></td>
            <td className="max-w-72 whitespace-normal px-4 py-3 text-xs" data-label="Productos">{supplier.productos.length ? supplier.productos.map((item) => `${item.nombre} (${item.codigo})`).join(", ") : <span className="text-muted">Sin productos asociados</span>}</td>
            <td className="px-4 py-3" data-label="Pago"><SupplierExpenseDialog supplier={supplier} today={today} active={supplier.activo} /></td>
          </tr>
        ))}</tbody>
      </table>
      </div>}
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
  const facts = [
    ["Persona de contacto", supplier.personaContacto || "No registrada"],
    ["Teléfono", supplier.telefono],
    ["Correo electrónico", supplier.correo || "No registrado"],
    ["Dirección", supplier.direccion || "No registrada"],
  ];

  return <div className="grid gap-5">
    <dl className="m-0 grid grid-cols-1 gap-3 sm:grid-cols-2">{facts.map(([label, value]) => <div className="min-w-0 rounded-xl border border-stone-200 bg-white p-4" key={label}><dt className="text-xs font-medium text-muted">{label}</dt><dd className="mb-0 mt-1 break-words text-sm font-semibold text-ink">{value}</dd></div>)}</dl>
    <section className="rounded-xl border border-stone-200 bg-white p-4 sm:p-5" aria-labelledby="supplier-products-heading">
      <div className="mb-3 flex items-center justify-between gap-3"><h3 className="m-0 text-sm font-semibold text-ink" id="supplier-products-heading">Productos que suministra</h3><span className="rounded-full bg-sage/10 px-2.5 py-1 text-xs font-semibold text-sage">{supplier.productos.length}</span></div>
      {supplier.productos.length ? <ul className="m-0 grid list-none gap-2 p-0 sm:grid-cols-2">{supplier.productos.map((product) => <li className="flex min-w-0 items-center justify-between gap-3 rounded-lg border border-stone-100 bg-stone-50/70 px-3 py-2.5" key={product.id}><span className="truncate text-sm font-medium text-ink">{product.nombre}</span><code className="shrink-0 rounded bg-white px-2 py-1 text-[11px] text-stone-600">{product.codigo}</code></li>)}</ul> : <p className="m-0 rounded-lg bg-stone-50 p-4 text-sm text-muted">No tiene productos asociados.</p>}
    </section>
    <section className="overflow-hidden rounded-xl border border-stone-200 bg-white" aria-labelledby="supplier-payment-history-heading">
      <header className="flex items-center justify-between gap-3 border-b border-stone-200 px-4 py-3 sm:px-5"><h3 className="m-0 text-sm font-semibold text-ink" id="supplier-payment-history-heading">Historial de pagos</h3><span className="rounded-full bg-sage/10 px-2.5 py-1 text-xs font-semibold text-sage">{payments.length}</span></header>
      {payments.length ? <div className="overflow-x-auto"><table className="w-full min-w-[560px] border-collapse text-left text-sm"><thead><tr className="border-b border-stone-200 bg-stone-50 text-[10px] uppercase tracking-wider text-muted"><th className="px-4 py-3">Fecha</th><th className="px-4 py-3">Concepto</th><th className="px-4 py-3">Importe</th><th className="px-4 py-3">Registrado por</th></tr></thead><tbody>{payments.map((payment) => <tr className="border-b border-stone-100 last:border-0" key={payment.id}><td className="whitespace-nowrap px-4 py-3 text-xs">{new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeZone: "America/Lima" }).format(new Date(`${payment.fecha}T12:00:00Z`))}</td><td className="max-w-64 break-words px-4 py-3">{payment.concepto}</td><td className="whitespace-nowrap px-4 py-3 font-semibold text-red-700">S/ {payment.importe}</td><td className="px-4 py-3 text-xs">{payment.usuario}</td></tr>)}</tbody></table></div> : <p className="m-0 p-5 text-sm text-muted">Todavía no hay pagos registrados para este proveedor.</p>}
    </section>
  </div>;
}
