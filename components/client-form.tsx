"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ToastMessage, ToastRedirect } from "@/components/toast-provider";
import { usePreserveFormOnError } from "@/components/use-preserve-form-on-error";
import { Button } from "@/components/ui/button";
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
const controlBase = "block h-11 w-full min-w-0 rounded-lg border bg-white px-3 text-sm text-ink outline-none transition focus:ring-2";
const controlNeutral = "border-stone-300 focus:border-sage focus:ring-sage/20";
const controlValid = "border-emerald-500 focus:border-emerald-600 focus:ring-emerald-500/20";

export function ClientForm({ client, onSuccess, onCancel }: { client?: ClientFormValues; onSuccess?: (message: string) => void; onCancel?: () => void }) {
  const [documentType, setDocumentType] = useState<ClientFormValues["tipoDocumento"]>(client?.tipoDocumento ?? "DNI");
  const [nameValue, setNameValue] = useState(client?.nombreRazonSocial ?? "");
  const [documentNumber, setDocumentNumber] = useState(client?.numeroDocumento ?? "");
  const [phoneNumber, setPhoneNumber] = useState(client?.telefono ?? "");
  const [touched, setTouched] = useState({ name: false, document: false, phone: false });
  const action = client?.id
    ? updateClientAction.bind(null, client.id)
    : createClientAction;
  const [state, formAction, pending] = useActionState(action, initialState);
  const { formRef, preserveBeforeSubmit } = usePreserveFormOnError(state);
  const successHandled = useRef(false);
  const documentTypeLabel = documentType === "CARNET_EXTRANJERIA" ? "Carnet de Extranjería" : documentType;
  const isEditing = Boolean(client?.id);
  const nameIsValid = nameValue.trim().length >= 2 && nameValue.trim().length <= 150;
  const documentLimits = documentType === "DNI" ? { min: 8, max: 8 } : documentType === "RUC" ? { min: 10, max: 11 } : { min: 4, max: 12 };
  const documentIsValid = new RegExp(`^\\d{${documentLimits.min},${documentLimits.max}}$`).test(documentNumber);
  const documentFeedback = documentIsValid
    ? <><span aria-hidden="true">✓</span> Documento válido.</>
    : documentNumber.length < documentLimits.min
      ? `Faltan ${documentLimits.min - documentNumber.length} dígitos para el mínimo de ${documentLimits.min}.`
      : `El máximo permitido es ${documentLimits.max} dígitos.`;
  const phoneIsValid = /^\d{9}$/.test(phoneNumber);
  const progress = Math.round(([nameIsValid, documentIsValid, phoneIsValid].filter(Boolean).length / 3) * 100);

  useEffect(() => {
    if (state.status !== "success" || !onSuccess || successHandled.current) return;
    successHandled.current = true;
    onSuccess(state.message);
  }, [state, onSuccess]);

  return (
    <section className="client-form-card overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm" aria-labelledby="client-form-title">
      <div className="h-1.5 w-full bg-stone-100" role="progressbar" aria-label="Campos obligatorios completados" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
        <div className="h-full rounded-r-full bg-sage transition-[width] duration-300 ease-out motion-reduce:transition-none" style={{ width: `${progress}%` }} />
      </div>
      <div className="client-form-heading flex items-center justify-between border-b border-stone-200 px-5 py-4 sm:px-6">
        <div>
          <h2 className="text-base font-semibold text-ink" id="client-form-title">{isEditing ? "Datos del cliente" : "Datos del nuevo cliente"}</h2>
          <p className="mt-1 text-xs text-muted">Los campos marcados son obligatorios.</p>
        </div>
      </div>

      <form action={formAction} className="client-form p-5 sm:p-6" ref={formRef} onSubmit={preserveBeforeSubmit}>
        <div className="client-form-grid grid grid-cols-1 items-start gap-x-5 gap-y-5 sm:grid-cols-2">
          <div className="client-field-full grid gap-2 sm:col-span-2">
            <label className="min-h-5 text-sm font-medium leading-5 text-stone-700" htmlFor="nombreRazonSocial">Nombre o razón social</label>
            <input
              id="nombreRazonSocial"
              name="nombreRazonSocial"
              type="text"
              className={`${controlBase} ${touched.name && nameIsValid ? controlValid : controlNeutral}`}
              autoComplete="organization"
              minLength={2}
              maxLength={150}
              value={nameValue}
              onChange={(event) => setNameValue(event.target.value)}
              onFocus={() => setTouched((current) => ({ ...current, name: true }))}
              aria-describedby="nombre-feedback"
              aria-invalid={touched.name && !nameIsValid}
              required
            />
            <small id="nombre-feedback" className={`flex min-h-4 items-center gap-1 text-xs ${nameIsValid ? "text-emerald-700" : "text-amber-700"}`} role={touched.name ? "status" : undefined} aria-live="polite">{!touched.name ? "" : nameIsValid ? <><span aria-hidden="true">✓</span> Nombre válido.</> : nameValue.trim().length === 0 ? "Ingresa el nombre o razón social." : `Falta ${Math.max(0, 2 - nameValue.trim().length)} ${2 - nameValue.trim().length === 1 ? "carácter" : "caracteres"} como mínimo.`}</small>
          </div>
          <div className="grid min-w-0 content-start gap-2">
            <label className="min-h-5 text-sm font-medium leading-5 text-stone-700" htmlFor="tipoDocumento">Tipo de documento</label>
            <select
              id="tipoDocumento"
              name="tipoDocumento"
              className={`${controlBase} ${controlNeutral}`}
              value={documentType}
              onChange={(event) => {
                const nextType = event.target.value as ClientFormValues["tipoDocumento"];
                const maxLength = nextType === "DNI" ? 8 : nextType === "RUC" ? 11 : 12;
                setDocumentType(nextType);
                setDocumentNumber((current) => current.slice(0, maxLength));
              }}
              required
            >
              <option value="DNI">DNI</option>
              <option value="RUC">RUC</option>
              <option value="CARNET_EXTRANJERIA">Carnet de Extranjería</option>
            </select>
            <small className="min-h-4 text-xs leading-4 text-muted">Elige el tipo para validar el número.</small>
          </div>
          <div className="grid min-w-0 content-start gap-2">
            <label className="min-h-5 text-sm font-medium leading-5 text-stone-700" htmlFor="numeroDocumento">Número de {documentTypeLabel}</label>
            <input
              id="numeroDocumento"
              name="numeroDocumento"
              type="text"
              className={`${controlBase} ${touched.document && documentIsValid ? controlValid : controlNeutral}`}
              inputMode="numeric"
              pattern={`[0-9]{${documentLimits.min},${documentLimits.max}}`}
              minLength={documentLimits.min}
              maxLength={documentLimits.max}
              placeholder={documentType === "DNI" ? "8 dígitos exactos" : documentType === "RUC" ? "10 a 11 dígitos" : "4 a 12 dígitos"}
              value={documentNumber}
              onChange={(event) => setDocumentNumber(event.target.value.replace(/\D/g, "").slice(0, documentLimits.max))}
              onFocus={() => setTouched((current) => ({ ...current, document: true }))}
              aria-describedby="documento-feedback"
              aria-invalid={touched.document && !documentIsValid}
              required
            />
            <small id="documento-feedback" className={`flex min-h-4 items-center gap-1 text-xs ${documentIsValid ? "text-emerald-700" : "text-amber-700"}`} role={touched.document ? "status" : undefined} aria-live="polite">{!touched.document ? "" : documentFeedback}</small>
          </div>
          <div className="client-field-full grid min-w-0 gap-2 sm:col-span-2">
            <label className="min-h-5 text-sm font-medium leading-5 text-stone-700" htmlFor="telefono">Teléfono</label>
            <input
              id="telefono"
              name="telefono"
              type="tel"
              className={`${controlBase} ${touched.phone && phoneIsValid ? controlValid : controlNeutral}`}
              autoComplete="tel"
              inputMode="numeric"
              pattern="[0-9]{9}"
              minLength={9}
              maxLength={9}
              placeholder="9 dígitos"
              value={phoneNumber}
              onChange={(event) => setPhoneNumber(event.target.value.replace(/\D/g, "").slice(0, 9))}
              onFocus={() => setTouched((current) => ({ ...current, phone: true }))}
              aria-describedby="telefono-feedback"
              aria-invalid={touched.phone && !phoneIsValid}
              required
            />
            <small id="telefono-feedback" className={`flex min-h-4 items-center gap-1 text-xs ${phoneIsValid ? "text-emerald-700" : "text-amber-700"}`} role={touched.phone ? "status" : undefined} aria-live="polite">{!touched.phone ? "" : phoneIsValid ? <><span aria-hidden="true">✓</span> Teléfono válido.</> : `Faltan ${Math.max(0, 9 - phoneNumber.length)} ${9 - phoneNumber.length === 1 ? "número" : "números"}.`}</small>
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
