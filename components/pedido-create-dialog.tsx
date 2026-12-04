"use client";

import { ActionDialog } from "@/components/action-dialog";
import { PedidoForm } from "@/components/pedido-form";

type Client = { id: string; nombreRazonSocial: string; tipoDocumento: string; numeroDocumento: string };

export function PedidoCreateDialog({ clients }: { clients: Client[] }) {
  return <ActionDialog
    trigger={<><span aria-hidden="true">+</span> Registrar pedido</>}
    triggerClass="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-sage px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-walnut focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2"
    eyebrow="Gestión de pedidos"
    title="Registrar pedido"
    description="Registra el mueble a medida, la fecha de entrega y el precio acordado."
    size="wide"
  >
    {({ close, success }) => <PedidoForm clients={clients} onSuccess={success} onCancel={close} />}
  </ActionDialog>;
}
