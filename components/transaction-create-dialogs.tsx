"use client";

import { ActionDialog } from "@/components/action-dialog";
import { QuoteForm, type QuoteClientOption, type QuoteProductOption } from "@/components/quote-form";
import { SaleForm, type SaleClientOption, type SaleProductOption } from "@/components/sale-form";
import type { ReactNode } from "react";

const defaultTriggerClass = "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-sage px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-walnut focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2";

export function QuoteCreateDialog({ clients, products, today, successRedirect, triggerClass, triggerContent }: { clients: QuoteClientOption[]; products: QuoteProductOption[]; today: string; successRedirect?: string; triggerClass?: string; triggerContent?: ReactNode }) {
  return (
    <ActionDialog
      trigger={triggerContent ?? <><span aria-hidden="true">+</span> Nueva cotización</>}
      triggerClass={triggerClass ?? defaultTriggerClass}
      eyebrow="Gestión de cotizaciones"
      title="Nueva cotización"
      description="Elige el cliente y define si el mueble está disponible en tienda o es un pedido a medida."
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
      eyebrow="Punto de venta"
      title="Registrar venta"
      description="Selecciona el cliente, agrega productos y confirma las cantidades."
      successRedirect={successRedirect}
    >
      {({ close, success }) => <SaleForm clients={clients} products={products} onSuccess={success} onCancel={close} />}
    </ActionDialog>
  );
}
