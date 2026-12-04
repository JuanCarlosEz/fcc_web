"use client";

import { useActionState } from "react";
import Link from "next/link";
import { createEgresoAction, type CashExpenseFormState } from "@/app/caja/actions";
import { ToastMessage } from "@/components/toast-provider";
import { usePreserveFormOnError } from "@/components/use-preserve-form-on-error";

type Provider = { id: string; nombreRazonSocial: string };
const initialState: CashExpenseFormState = { status: "idle", message: "" };
const label = "grid min-w-0 gap-1.5 text-xs font-semibold text-stone-600";
const input = "h-10 w-full min-w-0 rounded-lg border border-stone-300 bg-white px-3 text-sm font-normal text-ink outline-none focus:border-sage focus:ring-2 focus:ring-sage/20 disabled:bg-stone-100";

export function CashExpenseForm({ providers, today }: { providers: Provider[]; today: string }) {
  const [state, action, pending] = useActionState(createEgresoAction, initialState);
  const { formRef, preserveBeforeSubmit } = usePreserveFormOnError(state);
  return <form action={action} className="grid grid-cols-1 items-end gap-4 p-5 sm:grid-cols-2 xl:grid-cols-[1fr_1.3fr_1fr_1fr_auto]" ref={formRef} onSubmit={preserveBeforeSubmit}>
    <label className={label}>Proveedor<select className={input} name="proveedorId" required defaultValue="" disabled={providers.length === 0}><option value="" disabled>{providers.length ? "Selecciona un proveedor" : "No hay proveedores registrados"}</option>{providers.map((provider) => <option key={provider.id} value={provider.id}>{provider.nombreRazonSocial}</option>)}</select></label>
    <label className={label}>Concepto<input className={input} name="concepto" type="text" required minLength={2} maxLength={300} placeholder="Ej. Compra de madera y materiales" /></label>
    <label className={label}>Importe (S/)<input className={input} name="importe" type="number" min="0.01" max="9999999999.99" step="0.01" required /></label>
    <label className={label}>Fecha<input className={input} name="fecha" type="date" max={today} defaultValue={today} required /></label>
    <ToastMessage state={state} />
    <button className="min-h-10 rounded-lg bg-sage px-4 text-sm font-semibold text-white transition hover:bg-walnut disabled:opacity-60" type="submit" disabled={providers.length === 0 || pending}>{pending ? "Registrando…" : "Registrar egreso"}</button>
    {providers.length === 0 && <p className="m-0 text-xs text-red-700 sm:col-span-2 xl:col-span-full">Registra primero un proveedor en <Link className="font-semibold underline" href="/proveedores">Proveedores</Link>.</p>}
  </form>;
}
