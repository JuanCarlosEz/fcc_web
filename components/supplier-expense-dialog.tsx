"use client";

import { useState } from "react";
import { ActionDialog } from "@/components/action-dialog";
import { CashExpenseForm } from "@/components/cash-expense-form";
import { ModuleIcon } from "@/components/module-icon";

type Supplier = { id: string; nombreRazonSocial: string };

export function SupplierExpenseDialog({ supplier, today, active }: { supplier: Supplier; today: string; active: boolean }) {
  const [open, setOpen] = useState(false);

  return <>
    <button
      className="grid size-9 place-items-center rounded-lg border border-stone-300 bg-white text-sage transition hover:border-sage hover:bg-sage/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage disabled:cursor-not-allowed disabled:opacity-40"
      type="button"
      aria-label={`Registrar pago a ${supplier.nombreRazonSocial}`}
      title={active ? "Registrar pago o egreso" : "El proveedor está inactivo"}
      disabled={!active}
      onClick={(event) => { event.stopPropagation(); setOpen(true); }}
    >
      <ModuleIcon name="cash" className="size-4" />
    </button>
    <ActionDialog
      open={open}
      onOpenChange={setOpen}
      eyebrow="Caja · egreso a proveedor"
      title="Registrar pago"
      description={`Registra el concepto, importe y fecha del pago para ${supplier.nombreRazonSocial}.`}
      size="wide"
    >
      {({ close, success }) => <CashExpenseForm providers={[supplier]} selectedProvider={supplier} source="proveedores" today={today} onSuccess={success} onCancel={close} />}
    </ActionDialog>
  </>;
}
