"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteProveedorAction } from "@/app/proveedores/actions";
import { ActionDialog } from "@/components/action-dialog";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { useToast } from "@/components/toast-provider";
import { SupplierForm, type ProductOption, type SupplierFormValues } from "@/components/supplier-form";

type SupplierRow = SupplierFormValues & {
  personaContacto: string | null;
  correo: string | null;
  direccion: string | null;
  productos: { id: string; codigo: string; nombre: string }[];
};

export function SuppliersTable({ suppliers, products }: { suppliers: SupplierRow[]; products: ProductOption[] }) {
  const router = useRouter();
  const pushToast = useToast();
  const [selectedSupplier, setSelectedSupplier] = useState<SupplierRow | null>(null);
  const [isEditingSupplier, setIsEditingSupplier] = useState(false);
  const [supplierToDelete, setSupplierToDelete] = useState<SupplierRow | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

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

  if (!suppliers.length) {
    return <div className="rounded-xl border border-dashed border-stone-300 bg-ivory p-8 text-center"><strong className="text-sm font-semibold text-ink">Aún no hay proveedores.</strong><p className="mb-0 mt-2 text-sm text-muted">Registra aquí los proveedores que abastecen tus muebles y materiales.</p></div>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[780px] border-collapse text-left">
        <thead><tr className="border-b border-stone-200 bg-stone-50 text-[10px] uppercase tracking-wider text-muted"><th className="px-4 py-3">Proveedor</th><th className="px-4 py-3">Contacto</th><th className="px-4 py-3">Teléfono</th><th className="px-4 py-3">Correo / dirección</th><th className="px-4 py-3">Productos suministrados</th></tr></thead>
        <tbody>{suppliers.map((supplier) => (
          <tr className="cursor-pointer border-b border-stone-100 align-top text-sm text-stone-700 last:border-0 transition-colors hover:bg-sage/5 focus:bg-sage/5 focus:outline-none" key={supplier.id} onClick={() => { setIsEditingSupplier(false); setSelectedSupplier(supplier); }} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setIsEditingSupplier(false); setSelectedSupplier(supplier); } }} tabIndex={0} role="button" aria-label={`Ver detalle de ${supplier.nombreRazonSocial}`}>
            <td className="px-4 py-3" data-label="Proveedor"><strong className="font-semibold text-ink">{supplier.nombreRazonSocial}</strong>{supplier.personaContacto && <small className="mt-1 block text-xs text-muted">{supplier.personaContacto}</small>}</td>
            <td className="px-4 py-3" data-label="Contacto">{supplier.personaContacto ?? "—"}</td>
            <td className="whitespace-nowrap px-4 py-3" data-label="Teléfono">{supplier.telefono}</td>
            <td className="max-w-52 break-words px-4 py-3" data-label="Correo / dirección">{supplier.correo ?? "—"}<small className="mt-1 block text-xs text-muted">{supplier.direccion ?? ""}</small></td>
            <td className="max-w-72 whitespace-normal px-4 py-3 text-xs" data-label="Productos">{supplier.productos.length ? supplier.productos.map((item) => `${item.nombre} (${item.codigo})`).join(", ") : <span className="text-muted">Sin productos asociados</span>}</td>
          </tr>
        ))}</tbody>
      </table>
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
          : <SupplierDetails supplier={selectedSupplier} />)}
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

function SupplierDetails({ supplier }: { supplier: SupplierRow }) {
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
  </div>;
}
