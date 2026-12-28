"use client";

import { useActionState, useEffect, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ThumbsUp, Truck } from "lucide-react";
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

type SupplierFields = {
  nombreRazonSocial: string;
  personaContacto: string;
  telefono: string;
  correo: string;
  direccion: string;
};
type FieldName = keyof SupplierFields;

const initialState: SupplierFormState = { status: "idle", message: "" };
const label = "grid min-w-0 content-start gap-1.5 text-xs font-semibold text-stone-600";
const input = "h-10 w-full min-w-0 rounded-lg border border-stone-300 bg-white px-3 text-sm font-normal text-ink outline-none focus:border-sage focus:ring-2 focus:ring-sage/20 aria-[invalid=true]:border-red-500 aria-[invalid=true]:focus:ring-red-200 data-[valid=true]:border-emerald-600";
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validateField(name: FieldName, value: string) {
  const clean = value.trim();
  switch (name) {
    case "nombreRazonSocial":
      if (!clean) return "Ingresa el nombre o razón social.";
      if (clean.length > 50) return "El nombre no puede superar los 50 caracteres.";
      return "";
    case "personaContacto":
      if (!clean) return "Ingresa la persona de contacto.";
      if (clean.length > 50) return "El contacto no puede superar los 50 caracteres.";
      return "";
    case "telefono":
      if (!clean) return "Ingresa el teléfono.";
      if (!/^\d+$/.test(clean)) return "El teléfono solo admite números.";
      if (clean.length < 9) return `Faltan ${9 - clean.length} dígitos para completar el teléfono.`;
      if (clean.length > 9) return "El teléfono debe tener exactamente 9 dígitos.";
      return "";
    case "correo":
      if (!clean) return "Ingresa el correo electrónico.";
      if (clean.length > 150) return "El correo no puede superar los 150 caracteres.";
      if (!emailPattern.test(clean)) return "Ingresa un correo válido, por ejemplo nombre@dominio.com.";
      return "";
    case "direccion":
      if (!clean) return "Ingresa la dirección.";
      if (clean.length > 250) return "La dirección no puede superar los 250 caracteres.";
      if (clean.length < 5) return "La dirección debe tener al menos 5 caracteres.";
      return "";
  }
}

export function SupplierForm({ products, supplier, onSuccess, onCancel }: { products: ProductOption[]; supplier?: SupplierFormValues; onSuccess?: (message: string) => void; onCancel?: () => void }) {
  const isEditing = Boolean(supplier?.id);
  const formActionCreator = supplier?.id ? updateProveedorAction.bind(null, supplier.id) : createProveedorAction;
  const [state, action, pending] = useActionState(formActionCreator, initialState);
  const { formRef, preserveBeforeSubmit } = usePreserveFormOnError(state);
  const [values, setValues] = useState<SupplierFields>({
    nombreRazonSocial: supplier?.nombreRazonSocial ?? "",
    personaContacto: supplier?.personaContacto ?? "",
    telefono: supplier?.telefono ?? "",
    correo: supplier?.correo ?? "",
    direccion: supplier?.direccion ?? "",
  });
  const [selectedProducts, setSelectedProducts] = useState<string[]>(supplier?.productoIds ?? []);
  const [touched, setTouched] = useState<Partial<Record<FieldName | "productoIds", boolean>>>({});

  useEffect(() => {
    if (state.status !== "success" || !onSuccess) return;
    const closeTimer = window.setTimeout(() => onSuccess(state.message), 1200);
    return () => window.clearTimeout(closeTimer);
  }, [state, onSuccess]);

  function changeField(name: FieldName, value: string) {
    setValues((current) => ({ ...current, [name]: value }));
    setTouched((current) => ({ ...current, [name]: true }));
  }

  function submitForm(event: FormEvent<HTMLFormElement>) {
    preserveBeforeSubmit(event);
    const allTouched: Partial<Record<FieldName | "productoIds", boolean>> = {
      nombreRazonSocial: true,
      personaContacto: true,
      telefono: true,
      correo: true,
      direccion: true,
      productoIds: true,
    };
    setTouched(allTouched);
    const hasFieldErrors = (Object.keys(values) as FieldName[]).some((name) => Boolean(validateField(name, values[name])));
    if (hasFieldErrors || selectedProducts.length === 0) event.preventDefault();
  }

  function fieldFeedback(name: FieldName) {
    if (!touched[name]) return null;
    const error = validateField(name, values[name]);
    if (error) return <small className="text-xs font-medium text-red-700" aria-live="polite">{error}</small>;
    if (values[name].trim()) return <small className="text-xs font-semibold text-emerald-700" aria-live="polite">✓ Correcto</small>;
    return null;
  }

  return <form action={action} noValidate className="grid grid-cols-1 gap-4 sm:grid-cols-2" ref={formRef} onSubmit={submitForm}>
    <label className={label}>Nombre o razón social
      <input className={input} name="nombreRazonSocial" type="text" minLength={1} maxLength={50} autoComplete="organization" defaultValue={supplier?.nombreRazonSocial ?? ""} required aria-invalid={Boolean(touched.nombreRazonSocial && validateField("nombreRazonSocial", values.nombreRazonSocial))} aria-describedby={touched.nombreRazonSocial ? "supplier-name-feedback" : undefined} data-valid={touched.nombreRazonSocial && !validateField("nombreRazonSocial", values.nombreRazonSocial) && values.nombreRazonSocial.trim() ? "true" : undefined} onFocus={() => setTouched((current) => ({ ...current, nombreRazonSocial: true }))} onChange={(event) => changeField("nombreRazonSocial", event.target.value)} />
      <span id="supplier-name-feedback">{fieldFeedback("nombreRazonSocial")}</span>
    </label>
    <label className={label}>Persona de contacto
      <input className={input} name="personaContacto" type="text" minLength={1} maxLength={50} autoComplete="name" defaultValue={supplier?.personaContacto ?? ""} required aria-invalid={Boolean(touched.personaContacto && validateField("personaContacto", values.personaContacto))} aria-describedby={touched.personaContacto ? "supplier-contact-feedback" : undefined} data-valid={touched.personaContacto && !validateField("personaContacto", values.personaContacto) && values.personaContacto.trim() ? "true" : undefined} onFocus={() => setTouched((current) => ({ ...current, personaContacto: true }))} onChange={(event) => changeField("personaContacto", event.target.value)} />
      <span id="supplier-contact-feedback">{fieldFeedback("personaContacto")}</span>
    </label>
    <label className={label}>Teléfono
      <input className={input} name="telefono" type="tel" inputMode="numeric" pattern="\d{9}" minLength={9} maxLength={9} autoComplete="tel" defaultValue={supplier?.telefono ?? ""} required aria-invalid={Boolean(touched.telefono && validateField("telefono", values.telefono))} aria-describedby={touched.telefono ? "supplier-phone-feedback" : undefined} data-valid={touched.telefono && !validateField("telefono", values.telefono) ? "true" : undefined} onFocus={() => setTouched((current) => ({ ...current, telefono: true }))} onChange={(event) => { const numericValue = event.currentTarget.value.replace(/\D/g, "").slice(0, 9); event.currentTarget.value = numericValue; changeField("telefono", numericValue); }} />
      <span id="supplier-phone-feedback">{fieldFeedback("telefono")}</span>
    </label>
    <label className={label}>Correo electrónico
      <input className={input} name="correo" type="email" maxLength={150} autoComplete="email" defaultValue={supplier?.correo ?? ""} required aria-invalid={Boolean(touched.correo && validateField("correo", values.correo))} aria-describedby={touched.correo ? "supplier-email-feedback" : undefined} data-valid={touched.correo && !validateField("correo", values.correo) ? "true" : undefined} onFocus={() => setTouched((current) => ({ ...current, correo: true }))} onChange={(event) => changeField("correo", event.target.value)} />
      <span id="supplier-email-feedback">{fieldFeedback("correo")}</span>
    </label>
    <label className={`${label} sm:col-span-2`}>Dirección
      <input className={input} name="direccion" type="text" minLength={5} maxLength={250} autoComplete="street-address" defaultValue={supplier?.direccion ?? ""} required aria-invalid={Boolean(touched.direccion && validateField("direccion", values.direccion))} aria-describedby={touched.direccion ? "supplier-address-feedback" : undefined} data-valid={touched.direccion && !validateField("direccion", values.direccion) ? "true" : undefined} onFocus={() => setTouched((current) => ({ ...current, direccion: true }))} onChange={(event) => changeField("direccion", event.target.value)} />
      <span id="supplier-address-feedback">{fieldFeedback("direccion")}</span>
    </label>
    <fieldset className="grid min-w-0 gap-2 rounded-lg border border-stone-200 p-4 sm:col-span-2" aria-describedby={touched.productoIds && selectedProducts.length === 0 ? "supplier-products-feedback" : undefined}>
      <legend className="px-1 text-xs font-semibold text-stone-600">Productos que suministra</legend>
      {products.length ? products.map((product) => <label className="flex items-center gap-2 text-sm text-stone-700" key={product.id}><input className="size-4 accent-sage" type="checkbox" name="productoIds" value={product.id} checked={selectedProducts.includes(product.id)} onFocus={() => setTouched((current) => ({ ...current, productoIds: true }))} onChange={(event) => { setTouched((current) => ({ ...current, productoIds: true })); setSelectedProducts((current) => event.target.checked ? [...current, product.id] : current.filter((id) => id !== product.id)); }} /><span>{product.nombre} <small className="text-xs text-muted">{product.codigo}</small></span></label>) : <p className="m-0 text-sm text-muted">Registra productos antes de asociarlos al proveedor.</p>}
      <div id="supplier-products-feedback" className="text-xs" aria-live="polite">
        {touched.productoIds && selectedProducts.length === 0 ? <span className="font-medium text-red-700">Selecciona al menos un producto.</span> : selectedProducts.length > 0 ? <span className="font-semibold text-emerald-700">✓ {selectedProducts.length} producto(s) seleccionado(s).</span> : <span className="text-muted">Selecciona al menos un producto.</span>}
      </div>
    </fieldset>
    {onSuccess ? <ToastMessage state={state.status === "error" ? state : { status: "idle", message: "" }} /> : <ToastMessage state={state} />}
    <div className="flex flex-wrap items-center justify-end gap-2 border-t border-stone-200 pt-4 sm:col-span-2">
      {onCancel ? <button className="min-h-10 rounded-lg border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-700 hover:bg-stone-50" type="button" onClick={onCancel}>Cancelar</button> : <Link className="px-3 py-2 text-sm font-semibold text-sage hover:underline" href="/proveedores">Cancelar</Link>}
      <motion.button
        className="relative inline-flex shrink-0 items-center justify-center overflow-hidden bg-sage font-semibold text-white shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2 disabled:cursor-default"
        type="submit"
        disabled={pending || state.status === "success" || products.length === 0}
        aria-label={state.status === "success" ? "Proveedor registrado correctamente" : isEditing ? "Guardar cambios del proveedor" : "Registrar nuevo proveedor"}
        animate={state.status === "success"
          ? { width: 64, height: 64, borderRadius: 999, backgroundColor: "#16a34a" }
          : { width: isEditing ? 168 : 252, height: 44, borderRadius: 12, backgroundColor: "#557765" }}
        transition={{ type: "spring", stiffness: 280, damping: 25, mass: 0.75 }}
      >
        <AnimatePresence mode="wait" initial={false}>
          {state.status === "success" ? (
            <motion.span
              key="supplier-success"
              className="relative grid size-9 place-items-center"
              initial={{ opacity: 0, scale: 0.35, rotate: -18 }}
              animate={{ opacity: 1, scale: [0.35, 1.18, 1], rotate: 0 }}
              exit={{ opacity: 0, scale: 0.5 }}
              transition={{ type: "spring", stiffness: 520, damping: 13 }}
              aria-hidden="true"
            >
              <ThumbsUp className="size-6" strokeWidth={2.4} />
              <motion.span className="absolute -bottom-1 -right-2 grid size-5 place-items-center rounded-full bg-white text-green-700 shadow-sm" initial={{ scale: 0 }} animate={{ scale: [0, 1.2, 1] }} transition={{ type: "spring", stiffness: 500, damping: 12, delay: 0.08 }}>
                <Truck className="size-3" strokeWidth={2.5} />
              </motion.span>
            </motion.span>
          ) : (
            <motion.span
              key="supplier-idle"
              className="inline-flex min-w-max items-center justify-center gap-2 px-4 text-sm"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
            >
              {pending ? <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" /> : <Truck className="size-[18px]" strokeWidth={2} aria-hidden="true" />}
              {pending ? "Guardando…" : isEditing ? "Guardar cambios" : "Registrar nuevo proveedor"}
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>
    </div>
  </form>;
}
