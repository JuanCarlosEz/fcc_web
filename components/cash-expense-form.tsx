"use client";

import { useActionState, useEffect, useRef } from "react";
import Link from "next/link";
import { createEgresoAction, type CashExpenseFormState } from "@/app/caja/actions";
import { ToastMessage } from "@/components/toast-provider";
import { usePreserveFormOnError } from "@/components/use-preserve-form-on-error";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

type Provider = { id: string; nombreRazonSocial: string };
const initialState: CashExpenseFormState = { status: "idle", message: "" };
const label = "grid min-w-0 content-start gap-1 text-[13px] font-semibold text-ink/80";

export function CashExpenseForm({ providers, today, selectedProvider, source, onSuccess, onCancel }: { providers: Provider[]; today: string; selectedProvider?: Provider; source?: "proveedores"; onSuccess?: (message: string) => void; onCancel?: () => void }) {
  const [state, action, pending] = useActionState(createEgresoAction, initialState);
  const { formRef, preserveBeforeSubmit } = usePreserveFormOnError(state);
  const handledSuccess = useRef(false);
  useEffect(() => {
    if (state.status !== "success" || !state.message || !onSuccess || handledSuccess.current) return;
    handledSuccess.current = true;
    onSuccess(state.message);
  }, [state, onSuccess]);
  return <form action={action} className="grid grid-cols-1 gap-2 p-4 sm:grid-cols-2" ref={formRef} onSubmit={preserveBeforeSubmit}>
  {selectedProvider ? <><input type="hidden" name="proveedorId" value={selectedProvider.id} /><label className={label}>Proveedor<Input value={selectedProvider.nombreRazonSocial} readOnly /></label></> : <label className={label}>Proveedor<Select name="proveedorId" required defaultValue="" disabled={providers.length === 0}><option value="" disabled>{providers.length ? "Selecciona un proveedor" : "No hay proveedores registrados"}</option>{providers.map((provider) => <option key={provider.id} value={provider.id}>{provider.nombreRazonSocial}</option>)}</Select></label>}
  {source && <input type="hidden" name="origen" value={source} />}
  <label className={label}>Concepto<Input name="concepto" type="text" required minLength={2} maxLength={300} placeholder="Ej. Compra de madera y materiales" /></label>
  <label className={label}>Importe (S/)<Input name="importe" type="number" min="0.01" max="9999999999.99" step="0.01" placeholder="0.00" required /></label>
  <label className={label}>Fecha<Input name="fecha" type="date" max={today} defaultValue={today} required /></label>
  <ToastMessage state={onSuccess && state.status === "success" ? { status: "idle", message: "" } : state} />
  <div className="flex flex-wrap justify-end gap-2 pt-1 sm:col-span-2">
    {onCancel && <button className="min-h-10 rounded-lg border border-[#d5dae0] bg-white px-4 text-[13px] font-semibold text-ink hover:bg-[#f3f4f6] disabled:opacity-60" type="button" onClick={onCancel} disabled={pending}>Cancelar</button>}
    <button className="min-h-10 rounded-lg border-0 bg-sage px-4 text-[13px] font-semibold text-white hover:bg-sage-dark disabled:opacity-60" type="submit" disabled={providers.length === 0 || pending}>{pending ? "Registrando…" : "Registrar egreso"}</button>
  </div>
  {providers.length === 0 && <p className="m-0 text-xs text-mahogany sm:col-span-2">Registra primero un proveedor en <Link className="font-semibold underline" href="/proveedores">Proveedores</Link>.</p>}
</form>;
}