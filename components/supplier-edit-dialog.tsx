"use client";

import { ActionDialog } from "@/components/action-dialog";
import { SupplierForm, type ProductOption, type SupplierFormValues } from "@/components/supplier-form";

export function SupplierEditDialog({ supplier, products, triggerClass }: { supplier: SupplierFormValues; products: ProductOption[]; triggerClass?: string }) {
  return (
    <ActionDialog
      trigger="Editar"
      triggerClass={triggerClass ?? "inline-flex min-h-9 items-center justify-center rounded-lg border border-sage/30 bg-white px-3 text-xs font-semibold text-sage transition hover:bg-sage/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage"}
      eyebrow="Gestión de proveedores"
      title="Editar proveedor"
      description={`Actualiza los datos de ${supplier.nombreRazonSocial} y sus productos asociados.`}
      size="wide"
    >
      {({ close, success }) => <SupplierForm key={supplier.id} products={products} supplier={supplier} onSuccess={success} onCancel={close} />}
    </ActionDialog>
  );
}
