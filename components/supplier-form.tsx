"use client";

import { useActionState, useState, type FormEvent } from "react";
import { Building2, ChevronDown, Mail, MapPin, Phone, Truck, User } from "lucide-react";
import Link from "next/link";
import { createProveedorAction, updateProveedorAction, type SupplierFormState } from "@/app/proveedores/actions";
import { ToastMessage } from "@/components/toast-provider";
import { usePreserveFormOnError } from "@/components/use-preserve-form-on-error";
import { SuccessMorphButton } from "@/components/success-morph-button";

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
const label = "grid min-w-0 content-start gap-1 text-[13px] font-semibold text-ink/80";
const input = "h-10 w-full min-w-0 rounded-lg border border-[#d5dae0] bg-white pl-9 pr-3 text-sm font-normal text-ink outline-none focus:border-sage focus:ring-2 focus:ring-sage/20 aria-[invalid=true]:border-mahogany data-[valid=true]:border-[#4f5c24]";
const icon = "pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8b9298]";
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
  const [productsOpen, setProductsOpen] = useState(false);
  const [touched, setTouched] = useState<Partial<Record<FieldName | "productoIds", boolean>>>({});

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
    if (selectedProducts.length === 0) setProductsOpen(true);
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

  return <form action={action} noValidate className="grid grid-cols-1 gap-x-3 gap-y-2 sm:grid-cols-6" ref={formRef} onSubmit={submitForm}>
  <label className={`${label} sm:col-span-3`}>Nombre o razón social
    <span className="relative">
      <Building2 className={icon} aria-hidden="true" />
      <input className={input} placeholder="Ej. Maderera San José S.A.C." type="text" minLength={1} maxLength={50} autoComplete="organization" defaultValue={supplier?.nombreRazonSocial ?? ""} required aria-invalid={Boolean(touched.nombreRazonSocial && validateField("nombreRazonSocial", values.nombreRazonSocial))} aria-describedby={touched.nombreRazonSocial ? "supplier-name-feedback" : undefined} data-valid={touched.nombreRazonSocial && !validateField("nombreRazonSocial", values.nombreRazonSocial) && values.nombreRazonSocial.trim() ? "true" : undefined} onFocus={() => setTouched((current) => ({ ...current, nombreRazonSocial: true }))} onChange={(event) => changeField("nombreRazonSocial", event.target.value)} />
    </span>
    <span id="supplier-name-feedback">{fieldFeedback("nombreRazonSocial")}</span>
  </label>
  <label className={`${label} sm:col-span-3`}>Persona de contacto
    <span className="relative">
      <User className={icon} aria-hidden="true" />
      <input className={input} placeholder="Ej. Carlos Quispe" type="text" minLength={1} maxLength={50} autoComplete="name" defaultValue={supplier?.personaContacto ?? ""} required aria-invalid={Boolean(touched.personaContacto && validateField("personaContacto", values.personaContacto))} aria-describedby={touched.personaContacto ? "supplier-contact-feedback" : undefined} data-valid={touched.personaContacto && !validateField("personaContacto", values.personaContacto) && values.personaContacto.trim() ? "true" : undefined} onFocus={() => setTouched((current) => ({ ...current, personaContacto: true }))} onChange={(event) => changeField("personaContacto", event.target.value)} />
    </span>
    <span id="supplier-contact-feedback">{fieldFeedback("personaContacto")}</span>
  </label>
  <label className={`${label} sm:col-span-2`}>Teléfono
    <span className="relative">
      <Phone className={icon} aria-hidden="true" />
      <input className={input} placeholder="9 dígitos" type="tel" inputMode="numeric" pattern="\d{9}" minLength={9} maxLength={9} autoComplete="tel" defaultValue={supplier?.telefono ?? ""} required aria-invalid={Boolean(touched.telefono && validateField("telefono", values.telefono))} aria-describedby={touched.telefono ? "supplier-phone-feedback" : undefined} data-valid={touched.telefono && !validateField("telefono", values.telefono) ? "true" : undefined} onFocus={() => setTouched((current) => ({ ...current, telefono: true }))} onChange={(event) => { const numericValue = event.currentTarget.value.replace(/\D/g, "").slice(0, 9); event.currentTarget.value = numericValue; changeField("telefono", numericValue); }} />
    </span>
    <span id="supplier-phone-feedback">{fieldFeedback("telefono")}</span>
  </label>
  <label className={`${label} sm:col-span-4`}>Correo electrónico
    <span className="relative">
      <Mail className={icon} aria-hidden="true" />
      <input className={input} placeholder="nombre@dominio.com" type="email" maxLength={150} autoComplete="email" defaultValue={supplier?.correo ?? ""} required aria-invalid={Boolean(touched.correo && validateField("correo", values.correo))} aria-describedby={touched.correo ? "supplier-email-feedback" : undefined} data-valid={touched.correo && !validateField("correo", values.correo) ? "true" : undefined} onFocus={() => setTouched((current) => ({ ...current, correo: true }))} onChange={(event) => changeField("correo", event.target.value)} />
    </span>
    <span id="supplier-email-feedback">{fieldFeedback("correo")}</span>
  </label>
  <label className={`${label} sm:col-span-6`}>Dirección
    <span className="relative">
      <MapPin className={icon} aria-hidden="true" />
      <input className={input} placeholder="Calle, número y distrito" type="text" minLength={5} maxLength={250} autoComplete="street-address" defaultValue={supplier?.direccion ?? ""} required aria-invalid={Boolean(touched.direccion && validateField("direccion", values.direccion))} aria-describedby={touched.direccion ? "supplier-address-feedback" : undefined} data-valid={touched.direccion && !validateField("direccion", values.direccion) ? "true" : undefined} onFocus={() => setTouched((current) => ({ ...current, direccion: true }))} onChange={(event) => changeField("direccion", event.target.value)} />
    </span>
    <span id="supplier-address-feedback">{fieldFeedback("direccion")}</span>
  </label>

  <fieldset className="m-0 grid min-w-0 gap-1.5 border-0 p-0 sm:col-span-6" aria-describedby={touched.productoIds && selectedProducts.length === 0 ? "supplier-products-feedback" : undefined}>
    <legend className="mb-1 p-0 text-[13px] font-semibold text-ink/80">Productos que suministra</legend>
    <button className="flex h-10 w-full items-center justify-between rounded-lg border border-[#d5dae0] bg-white px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage" type="button" aria-expanded={productsOpen} aria-controls="supplier-products-list" onClick={() => setProductsOpen((open) => !open)}>
      <span className={selectedProducts.length ? "text-ink" : "text-muted"}>{selectedProducts.length ? `${selectedProducts.length} seleccionado(s)` : "Selecciona productos"}</span>
      <ChevronDown className={`size-4 text-muted transition-transform ${productsOpen ? "rotate-180" : ""}`} aria-hidden="true" />
    </button>
    <div id="supplier-products-list" className={productsOpen ? "grid max-h-44 gap-1 overflow-y-auto rounded-lg border border-[#d5dae0] p-1.5 sm:grid-cols-2" : "hidden"}>
      {products.map((product) => (
        <label className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-[13px] text-ink hover:bg-[#f8f9fa] has-[:checked]:bg-[#e8eed6]" key={product.id}>
          <input className="size-4 accent-sage" type="checkbox" name="productoIds" value={product.id} checked={selectedProducts.includes(product.id)} onChange={(event) => { setTouched((current) => ({ ...current, productoIds: true })); setSelectedProducts((current) => event.target.checked ? [...current, product.id] : current.filter((id) => id !== product.id)); }} />
          <span className="min-w-0 truncate">{product.nombre}</span>
          <small className="ml-auto text-xs text-muted">{product.codigo}</small>
        </label>
      ))}
    </div>
    {!productsOpen && selectedProducts.length > 0 && (
      <div className="flex max-h-16 flex-wrap gap-1 overflow-y-auto">
        {products.filter((product) => selectedProducts.includes(product.id)).map((product) => <span className="rounded-md bg-[#e8eed6] px-2 py-1 text-xs text-[#4f5c24]" key={product.id}>{product.nombre}</span>)}
      </div>
    )}
    {!products.length && <p className="m-0 text-xs text-muted">Registra productos antes de asociarlos al proveedor.</p>}
    {touched.productoIds && selectedProducts.length === 0 && <span id="supplier-products-feedback" className="text-xs font-medium text-mahogany" aria-live="polite">Selecciona al menos un producto.</span>}
  </fieldset>

  {onSuccess ? <div className="contents"><ToastMessage state={state.status === "error" ? state : { status: "idle", message: "" }} /></div> : <ToastMessage state={state} />}
  <div className="flex flex-wrap items-center justify-end gap-2 pt-1 sm:col-span-6">
    {onCancel ? <button className="min-h-10 rounded-lg border border-[#d5dae0] bg-white px-4 text-[13px] font-semibold text-ink hover:bg-[#f3f4f6]" type="button" onClick={onCancel}>Cancelar</button> : <Link className="px-3 py-2 text-[13px] font-semibold text-sage hover:underline" href="/proveedores">Cancelar</Link>}
    <SuccessMorphButton
      label={isEditing ? "Guardar cambios" : "Registrar nuevo proveedor"}
      pendingLabel="Guardando…"
      success={state.status === "success" && Boolean(onSuccess)}
      pending={pending}
      disabled={products.length === 0}
      onSuccessComplete={() => onSuccess?.(state.message)}
      width={isEditing ? 190 : 252}
      Icon={Truck}
    />
  </div>
</form>;
}