"use client";

import { useActionState, useEffect } from "react";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { createVendorAction } from "@/app/usuarios/actions";
import type { CreateVendorState } from "@/app/usuarios/actions";
import { ToastMessage } from "@/components/toast-provider";
import { usePreserveFormOnError } from "@/components/use-preserve-form-on-error";

const initialState: CreateVendorState = { status: "idle", message: "" };
const field = "grid min-w-0 content-start gap-2 text-sm font-semibold text-stone-700";
const control = "h-11 w-full rounded-lg border border-stone-300 bg-white px-3 text-sm font-normal text-ink outline-none focus:border-sage focus:ring-2 focus:ring-sage/20";

export function VendorRegistrationForm({ onSuccess, onCancel }: { onSuccess?: (message: string) => void; onCancel?: () => void } = {}) {
  const [state, formAction, pending] = useActionState(createVendorAction, initialState);
  const { formRef, preserveBeforeSubmit } = usePreserveFormOnError(state);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const passwordsMatch = password.length > 0 && confirmPassword.length > 0 && password === confirmPassword;
  const passwordsMismatch = password.length > 0 && confirmPassword.length > 0 && password !== confirmPassword;

  useEffect(() => {
    if (state.status === "success") onSuccess?.(state.message);
  }, [onSuccess, state]);

  function validateRequiredFields(event: FormEvent<HTMLFormElement>) {
    const data = new FormData(event.currentTarget);
    const errors: Record<string, string> = {};
    const requiredFields = [
      ["nombres", "Ingresa los nombres."],
      ["apellidos", "Ingresa los apellidos."],
      ["correo", "Ingresa el correo electrónico."],
      ["password", "Crea una contraseña."],
      ["confirmPassword", "Confirma la contraseña."],
    ];

    for (const [field, message] of requiredFields) {
      if (!String(data.get(field) ?? "").trim()) errors[field] = message;
    }

    setFieldErrors(errors);
    if (password !== confirmPassword) errors.confirmPassword = "Las contraseñas deben coincidir.";
    if (Object.keys(errors).length > 0) event.preventDefault();
  }

  function clearFieldError(field: string) {
    setFieldErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  return (
    <section className={`overflow-hidden rounded-2xl border border-stone-200 bg-ivory shadow-sm ${onSuccess ? "border-0 shadow-none" : ""}`}>
      {!onSuccess && (
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 px-5 py-4 sm:px-6">
          <div>
            <h2 className="m-0 text-lg font-semibold text-ink" id="vendor-form-title">Registrar vendedor</h2>
            <p className="mb-0 mt-1 text-sm text-muted">Completa los datos para crear su acceso al sistema.</p>
          </div>
          <span className="rounded-full bg-sage/10 px-3 py-1.5 text-[10px] font-bold tracking-wider text-sage">ROL: VENDEDOR</span>
        </div>
      )}

      <form action={formAction} className={onSuccess ? "p-1" : "p-5 sm:p-6"} ref={formRef} onSubmit={(event) => { preserveBeforeSubmit(event); validateRequiredFields(event); }}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className={field}>
            <label htmlFor="nombres">Nombres</label>
            <input className={control} id="nombres" name="nombres" type="text" autoComplete="given-name" minLength={2} maxLength={80} required aria-invalid={!!fieldErrors.nombres} aria-describedby={fieldErrors.nombres ? "nombres-error" : undefined} onChange={() => clearFieldError("nombres")} />
            {fieldErrors.nombres && <small id="nombres-error" className="text-xs font-medium text-red-700">{fieldErrors.nombres}</small>}
          </div>
          <div className={field}>
            <label htmlFor="apellidos">Apellidos</label>
            <input className={control} id="apellidos" name="apellidos" type="text" autoComplete="family-name" minLength={2} maxLength={80} required aria-invalid={!!fieldErrors.apellidos} aria-describedby={fieldErrors.apellidos ? "apellidos-error" : undefined} onChange={() => clearFieldError("apellidos")} />
            {fieldErrors.apellidos && <small id="apellidos-error" className="text-xs font-medium text-red-700">{fieldErrors.apellidos}</small>}
          </div>
          <div className={`${field} sm:col-span-2`}>
            <label htmlFor="correo">Correo electrónico <span className="font-normal text-muted">(usuario para iniciar sesión)</span></label>
            <input className={control} id="correo" name="correo" type="email" autoComplete="email" maxLength={254} required aria-invalid={!!fieldErrors.correo} aria-describedby={fieldErrors.correo ? "correo-error" : undefined} onChange={() => clearFieldError("correo")} />
            {fieldErrors.correo && <small id="correo-error" className="text-xs font-medium text-red-700">{fieldErrors.correo}</small>}
          </div>
          <div className={field}>
            <label htmlFor="password">Contraseña</label>
            <input className={`${control} ${passwordsMatch ? "border-emerald-500 bg-emerald-50" : passwordsMismatch ? "border-red-400 bg-red-50" : ""}`} id="password" name="password" type="password" autoComplete="new-password" minLength={8} maxLength={72} required aria-invalid={!!fieldErrors.password} aria-describedby={fieldErrors.password ? "password-error" : "password-help"} onChange={(event) => { setPassword(event.target.value); clearFieldError("password"); }} />
            <small id="password-help" className="text-xs font-normal text-muted">Mínimo 8 caracteres.</small>
            {fieldErrors.password && <small id="password-error" className="text-xs font-medium text-red-700">{fieldErrors.password}</small>}
          </div>
          <div className={field}>
            <label htmlFor="confirmPassword">Confirmar contraseña</label>
            <input className={`${control} ${passwordsMatch ? "border-emerald-500 bg-emerald-50" : passwordsMismatch ? "border-red-400 bg-red-50" : ""}`} id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" minLength={8} maxLength={72} required aria-invalid={!!fieldErrors.confirmPassword || passwordsMismatch} aria-describedby={fieldErrors.confirmPassword ? "confirm-password-error" : passwordsMatch ? "password-match-message" : passwordsMismatch ? "password-mismatch-message" : undefined} onChange={(event) => { setConfirmPassword(event.target.value); clearFieldError("confirmPassword"); }} />
            {fieldErrors.confirmPassword && <small id="confirm-password-error" className="text-xs font-medium text-red-700">{fieldErrors.confirmPassword}</small>}
            {passwordsMatch && <small id="password-match-message" className="text-xs font-bold text-emerald-700" role="status">Las contraseñas coinciden.</small>}
            {passwordsMismatch && <small id="password-mismatch-message" className="text-xs font-medium text-red-700" role="status">Las contraseñas no coinciden.</small>}
          </div>
        </div>

        {(!onSuccess || state.status === "error") && <ToastMessage state={state} />}
        {!onSuccess && state.status === "success" && (
          <Link className="mt-3 inline-block text-sm font-semibold text-sage underline" href="/usuarios">Volver a la lista de usuarios</Link>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 pt-4">
          <p className="m-0 text-xs text-muted">El rol queda asignado como Vendedor automáticamente.</p>
          <div className="flex flex-wrap justify-end gap-2">
            {onCancel && <button className="min-h-11 rounded-lg border border-stone-300 bg-white px-4 text-sm font-semibold text-ink transition hover:bg-fresno focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage" type="button" onClick={onCancel}>Cancelar</button>}
            <button className="min-h-11 rounded-lg bg-sage px-5 text-sm font-semibold text-white transition hover:bg-walnut disabled:cursor-wait disabled:opacity-60" type="submit" disabled={pending}>
              {pending ? "Registrando…" : "Registrar vendedor"}
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}
