"use client";

import { ActionDialog } from "@/components/action-dialog";
import { PedidoForm } from "@/components/pedido-form";
import type { ReactNode } from "react";

type Client = { id: string; nombreRazonSocial: string; tipoDocumento: string; numeroDocumento: string };

export function PedidoCreateDialog({ clients, successRedirect, triggerClass, triggerContent }: { clients: Client[]; successRedirect?: string; triggerClass?: string; triggerContent?: ReactNode }) {
  return <ActionDialog
    trigger={triggerContent ?? <><span aria-hidden="true">+</span> Registrar pedido</>}
    triggerClass={triggerClass ?? "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-md bg-sage px-4 text-[13px] font-semibold text-white shadow-sm transition-colors hover:bg-sage-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2"}
    eyebrow=""
    title="Registrar pedido"
    description="Muebles, referencias, entrega y adelanto."
    size="wide"
    successRedirect={successRedirect}
  >
    {({ close, success }) => <PedidoForm clients={clients} onSuccess={success} onCancel={close} />}
  </ActionDialog>;
}
