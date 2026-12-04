"use client";

import { ActionDialog } from "@/components/action-dialog";
import { QuoteForm, type QuoteClientOption, type QuoteProductOption } from "@/components/quote-form";
import { SaleForm, type SaleClientOption, type SaleProductOption } from "@/components/sale-form";

export function QuoteCreateDialog({ clients, products, today }: { clients: QuoteClientOption[]; products: QuoteProductOption[]; today: string }) {
  return (
    <ActionDialog
      trigger={<><span aria-hidden="true">+</span> Nueva cotización</>}
      triggerClass="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-sage px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-walnut focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2"
      eyebrow="Gestión de cotizaciones"
      title="Nueva cotización"
      description="Elige el cliente y define si el mueble está disponible en tienda o es un pedido a medida."
    >
      {({ close, success }) => <QuoteForm clients={clients} products={products} today={today} onSuccess={success} onCancel={close} />}
    </ActionDialog>
  );
}

export function SaleCreateDialog({ clients, products }: { clients: SaleClientOption[]; products: SaleProductOption[] }) {
  return (
    <ActionDialog
      trigger={<><span aria-hidden="true">+</span> Registrar venta</>}
      triggerClass="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-sage px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-walnut focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2"
      eyebrow="Punto de venta"
      title="Registrar venta"
      description="Selecciona el cliente, agrega productos y confirma las cantidades."
    >
      {({ close, success }) => <SaleForm clients={clients} products={products} onSuccess={success} onCancel={close} />}
    </ActionDialog>
  );
}
