"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ToastMessage, ToastRedirect } from "@/components/toast-provider";
import { usePreserveFormOnError } from "@/components/use-preserve-form-on-error";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  createClientAction,
  updateClientAction,
  type ClientFormState,
} from "@/app/clientes/actions";

type ClientFormValues = {
  id?: string;
  nombreRazonSocial: string;
  tipoDocumento: "DNI" | "RUC" | "CARNET_EXTRANJERIA";
  numeroDocumento: string;
  telefono: string;
};

const initialState: ClientFormState = { status: "idle", message: "" };

export function ClientForm({ client, onSuccess, onCancel }: { client?: ClientFormValues; onSuccess?: (message: string) => void; onCancel?: () => void }) {
  const [documentType, setDocumentType] = useState<ClientFormValues["tipoDocumento"]>(client?.tipoDocumento ?? "DNI");
  const [documentNumber, setDocumentNumber] = useState(client?.numeroDocumento ?? "");
  const action = client?.id
    ? updateClientAction.bind(null, client.id)
    : createClientAction;
  const [state, formAction, pending] = useActionState(action, initialState);
  const { formRef, preserveBeforeSubmit } = usePreserveFormOnError(state);
  const successHandled = useRef(false);
  const documentTypeLabel = documentType === "CARNET_EXTRANJERIA" ? "Carnet de Extranjería" : documentType;
  const isEditing = Boolean(client?.id);

  useEffect(() => {
    if (state.status !== "success" || !onSuccess || successHandled.current) return;
    successHandled.current = true;
    onSuccess(state.message);
  }, [state, onSuccess]);

  return (
    <section className="client-form-card overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm" aria-labelledby="client-form-title">
      <div className="client-form-heading flex items-center justify-between border-b border-stone-200 px-5 py-4 sm:px-6">
        <div>
          <h2 className="text-base font-semibold text-ink" id="client-form-title">{isEditing ? "Datos del cliente" : "Datos del nuevo cliente"}</h2>
          <p className="mt-1 text-xs text-muted">Los campos marcados son obligatorios.</p>
        </div>
      </div>

      <form action={formAction} className="client-form p-5 sm:p-6" ref={formRef} onSubmit={preserveBeforeSubmit}>
        <div className="client-form-grid grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
          <div className="client-field-full grid gap-2 sm:col-span-2">
            <label className="text-sm font-medium text-stone-700" htmlFor="nombreRazonSocial">Nombre o razón social</label>
            <Input
              id="nombreRazonSocial"
              name="nombreRazonSocial"
              type="text"
              className="h-10 w-full rounded-lg border border-stone-300 bg-white px-3 text-sm text-ink outline-none focus:border-sage focus:ring-2 focus:ring-sage/20"
              autoComplete="organization"
              minLength={2}
              maxLength={150}
              defaultValue={client?.nombreRazonSocial ?? ""}
              required
            />
          </div>
          <div className="grid gap-2">
            <label className="text-sm font-medium text-stone-700" htmlFor="tipoDocumento">Tipo de documento</label>
            <Select
              id="tipoDocumento"
              name="tipoDocumento"
              className="h-10 w-full rounded-lg border border-stone-300 bg-white px-3 text-sm text-ink outline-none focus:border-sage focus:ring-2 focus:ring-sage/20"
              value={documentType}
              onChange={(event) => setDocumentType(event.target.value as ClientFormValues["tipoDocumento"])}
              required
            >
              <option value="DNI">DNI</option>
              <option value="RUC">RUC</option>
              <option value="CARNET_EXTRANJERIA">Carnet de Extranjería</option>
            </Select>
          </div>
          <div className="grid gap-2">
            <label className="text-sm font-medium text-stone-700" htmlFor="numeroDocumento">Número de {documentTypeLabel}</label>
            <Input
              id="numeroDocumento"
              name="numeroDocumento"
              type="text"
              className="h-10 w-full rounded-lg border border-stone-300 bg-white px-3 text-sm text-ink outline-none focus:border-sage focus:ring-2 focus:ring-sage/20"
              inputMode="numeric"
              pattern="[0-9]{2,19}"
              minLength={2}
              maxLength={19}
              placeholder="De 2 a 19 dígitos"
              value={documentNumber}
              onChange={(event) => setDocumentNumber(event.target.value.replace(/\D/g, "").slice(0, 19))}
              required
            />
            <small className="text-xs text-muted">Ingresa solo números, entre 2 y 19 dígitos.</small>
          </div>
          <div className="client-field-full grid gap-2 sm:col-span-2">
            <label className="text-sm font-medium text-stone-700" htmlFor="telefono">Teléfono</label>
            <Input
              id="telefono"
              name="telefono"
              type="tel"
              className="h-10 w-full rounded-lg border border-stone-300 bg-white px-3 text-sm text-ink outline-none focus:border-sage focus:ring-2 focus:ring-sage/20"
              autoComplete="tel"
              inputMode="tel"
              maxLength={20}
              placeholder="Ej. +51 987 654 321"
              defaultValue={client?.telefono ?? ""}
              required
            />
            <small className="text-xs text-muted">Puedes incluir el código de país, espacios o guiones.</small>
          </div>
        </div>

        {onSuccess ? <ToastMessage state={state.status === "error" ? state : { status: "idle", message: "" }} /> : <ToastRedirect state={state} href="/clientes" />}
        {!onSuccess && state.status === "success" && (
          <Link className="success-list-link mt-3 inline-flex text-sm font-medium text-sage underline-offset-4 hover:underline" href="/clientes">Volver a la lista de clientes</Link>
        )}

        <div className="client-form-footer mt-6 flex flex-col-reverse justify-end gap-3 border-t border-stone-200 pt-5 sm:flex-row sm:items-center">
          {onCancel ? (
            <Button variant="outline" type="button" onClick={onCancel}>Cancelar</Button>
          ) : (
            <Link className="back-link inline-flex min-h-10 items-center justify-center rounded-lg border border-stone-300 bg-white px-4 text-sm font-medium text-stone-700 transition hover:bg-stone-50" href="/clientes">Cancelar</Link>
          )}
          <Button className="min-w-40 bg-sage hover:bg-walnut" type="submit" disabled={pending}>
            {pending ? "Guardando…" : isEditing ? "Guardar cambios" : "Registrar cliente"}
          </Button>
        </div>
      </form>
    </section>
  );
}
