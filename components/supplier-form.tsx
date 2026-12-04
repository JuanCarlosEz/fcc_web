"use client";

import { useActionState, useEffect, useRef } from "react";
import Link from "next/link";
import { createProveedorAction, updateProveedorAction, type SupplierFormState } from "@/app/proveedores/actions";
import { ToastMessage } from "@/components/toast-provider";
import { usePreserveFormOnError } from "@/components/use-preserve-form-on-error";

export type ProductOption = { id: string; codigo: string; nombre: string };
export type SupplierFormValues = {
  id: string;
  nombreRazonSocial: string;
  personaContacto: string | null;
  telefono: string;
  correo: string | null;
  direccion: string | null;
  productoIds: string[];
};
const initialState: SupplierFormState = { status: "idle", message: "" };
const label = "grid min-w-0 gap-1.5 text-xs font-semibold text-stone-600";
const input = "h-10 w-full min-w-0 rounded-lg border border-stone-300 bg-white px-3 text-sm font-normal text-ink outline-none focus:border-sage focus:ring-2 focus:ring-sage/20";

export function SupplierForm({ products, supplier, onSuccess, onCancel }: { products: ProductOption[]; supplier?: SupplierFormValues; onSuccess?: (message: string) => void; onCancel?: () => void }) {
  const isEditing = Boolean(supplier?.id);
  const formActionCreator = supplier?.id ? updateProveedorAction.bind(null, supplier.id) : createProveedorAction;
  const [state, action, pending] = useActionState(formActionCreator, initialState);
  const { formRef, preserveBeforeSubmit } = usePreserveFormOnError(state);
  const successHandled = useRef(false);
  useEffect(() => {
    if (state.status !== "success" || !onSuccess || successHandled.current) return;
    successHandled.current = true;
    onSuccess(state.message);
  }, [state, onSuccess]);
  return <form action={action} className="grid grid-cols-1 gap-4 sm:grid-cols-2" ref={formRef} onSubmit={preserveBeforeSubmit}>
    <label className={label}>Nombre o razón social<input className={input} name="nombreRazonSocial" type="text" minLength={2} maxLength={150} autoComplete="organization" defaultValue={supplier?.nombreRazonSocial ?? ""} required /></label>
    <label className={label}>Persona de contacto<input className={input} name="personaContacto" type="text" maxLength={120} defaultValue={supplier?.personaContacto ?? ""} /></label>
    <label className={label}>Teléfono<input className={input} name="telefono" type="tel" inputMode="tel" pattern="[-+()0-9 ]{7,20}" minLength={7} maxLength={20} defaultValue={supplier?.telefono ?? ""} required /></label>
    <label className={label}>Correo electrónico<input className={input} name="correo" type="email" maxLength={150} defaultValue={supplier?.correo ?? ""} /></label>
    <label className={`${label} sm:col-span-2`}>Dirección<input className={input} name="direccion" type="text" maxLength={250} defaultValue={supplier?.direccion ?? ""} /></label>
    <fieldset className="flex min-w-0 flex-wrap gap-x-4 gap-y-2 rounded-lg border border-stone-200 p-4 sm:col-span-2"><legend className="px-1 text-xs font-semibold text-stone-600">Productos que suministra</legend>
      {products.length ? products.map((product) => <label className="flex items-center gap-2 text-sm text-stone-700" key={product.id}><input className="size-4 accent-sage" type="checkbox" name="productoIds" value={product.id} defaultChecked={supplier?.productoIds.includes(product.id) ?? false} /><span>{product.nombre} <small className="text-xs text-muted">{product.codigo}</small></span></label>) : <p className="m-0 text-sm text-muted">Registra productos antes de asociarlos al proveedor.</p>}
    </fieldset>
    {onSuccess ? <ToastMessage state={state.status === "error" ? state : { status: "idle", message: "" }} /> : <ToastMessage state={state} />}
    <div className="flex flex-wrap items-center justify-end gap-2 border-t border-stone-200 pt-4 sm:col-span-2">{onCancel ? <button className="min-h-10 rounded-lg border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-700 hover:bg-stone-50" type="button" onClick={onCancel}>Cancelar</button> : <Link className="px-3 py-2 text-sm font-semibold text-sage hover:underline" href="/proveedores">Cancelar</Link>}<button className="min-h-10 rounded-lg bg-sage px-4 text-sm font-semibold text-white transition hover:bg-walnut disabled:opacity-60" type="submit" disabled={pending}>{pending ? "Guardando…" : isEditing ? "Guardar cambios" : "Guardar proveedor"}</button></div>
  </form>;
}
