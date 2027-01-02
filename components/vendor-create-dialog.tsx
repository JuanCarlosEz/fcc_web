"use client";
import { UserPlus } from "lucide-react";
import { ActionDialog } from "@/components/action-dialog";
import { VendorRegistrationForm } from "@/components/vendor-registration-form";

export function VendorCreateDialog() {
  return (
    <ActionDialog
    trigger={<><UserPlus className="size-4" strokeWidth={2} aria-hidden="true" /> Agregar vendedor</>}
    triggerClass="inline-flex min-h-10 items-center justify-center gap-2 rounded-[9px] bg-sage px-4 text-[13px] font-semibold text-white shadow-sm transition-colors hover:bg-sage-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2"
    eyebrow=""
    title="Registrar vendedor"
    description=""
    size="wide"
    >
      {({ close, success }) => <VendorRegistrationForm onSuccess={success} onCancel={close} />}
    </ActionDialog>
  );
}
