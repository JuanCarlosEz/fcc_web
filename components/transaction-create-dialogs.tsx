"use client";

import { ActionDialog } from "@/components/action-dialog";
import { QuoteForm, type QuoteClientOption, type QuoteProductOption } from "@/components/quote-form";
import { SaleForm, type SaleClientOption, type SaleProductOption } from "@/components/sale-form";
import type { ReactNode } from "react";

const defaultTriggerClass = "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-md bg-sage px-4 text-[13px] font-semibold text-white shadow-sm transition-colors hover:bg-sage-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2";

export function QuoteCreateDialog({ clients, products, today, successRedirect, triggerClass, triggerContent }: { clients: QuoteClientOption[]; products: QuoteProductOption[]; today: string; successRedirect?: string; triggerClass?: string; triggerContent?: ReactNode }) {
  return (
    <ActionDialog
      trigger={triggerContent ?? <><span aria-hidden="true">+</span> Registrar venta</>}
      triggerClass={triggerClass ?? defaultTriggerClass}
      eyebrow=""
      title="Nueva cotización"
      description="Cliente, tipo de atención y precio."
      successRedirect={successRedirect}
    >
      {({ close, success }) => <QuoteForm clients={clients} products={products} today={today} onSuccess={success} onCancel={close} />}
    </ActionDialog>
  );
}

export function SaleCreateDialog({ clients, products, successRedirect, triggerClass, triggerContent }: { clients: SaleClientOption[]; products: SaleProductOption[]; successRedirect?: string; triggerClass?: string; triggerContent?: ReactNode }) {
  return (
    <ActionDialog
      trigger={triggerContent ?? <><span aria-hidden="true">+</span> Registrar venta</>}
      triggerClass={triggerClass ?? defaultTriggerClass}
      eyebrow=""
      title="Registrar venta"
      description="Cliente, productos y cantidades."
      successRedirect={successRedirect}
    >
      {({ close, success }) => <SaleForm clients={clients} products={products} onSuccess={success} onCancel={close} />}
    </ActionDialog>
  );
}
