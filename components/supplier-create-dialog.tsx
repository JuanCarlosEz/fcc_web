"use client";

import { useState } from "react";
import { ActionDialog } from "@/components/action-dialog";
import { SupplierForm } from "@/components/supplier-form";

type ProductOption = { id: string; codigo: string; nombre: string };

export function SupplierCreateDialog({ products }: { products: ProductOption[] }) {
  const [hasRegisteredSupplier, setHasRegisteredSupplier] = useState(false);
  return (
    <ActionDialog
      trigger={<><span aria-hidden="true">+</span> {hasRegisteredSupplier ? "Reabrir formulario" : "Agregar proveedor"}</>}
      triggerClass="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-sage px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-walnut focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2"
      eyebrow="Gestión de proveedores"
      title="Agregar proveedor"
      description="Registra sus datos de contacto y selecciona los productos que suministra."
      size="wide"
    >
      {({ close, success }) => <SupplierForm products={products} onSuccess={(message) => { setHasRegisteredSupplier(true); success(message); }} onCancel={close} />}
    </ActionDialog>
  );
}
