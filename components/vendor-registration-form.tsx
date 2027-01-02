"use client";

import { useActionState, useEffect } from "react";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Lock, Mail, User } from "lucide-react";
import { Input } from "@/components/ui/input";
import { createVendorAction } from "@/app/usuarios/actions";
import type { CreateVendorState } from "@/app/usuarios/actions";
import { ToastMessage } from "@/components/toast-provider";
import { usePreserveFormOnError } from "@/components/use-preserve-form-on-error";

const initialState: CreateVendorState = { status: "idle", message: "" };
const field = "grid min-w-0 content-start gap-1 text-[13px] font-semibold text-ink/80";
const icon = "pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8b9298]";
const pad = { paddingLeft: "2.25rem" };
const errorText = "text-xs font-medium text-mahogany";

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
    <form action={formAction} className={`grid gap-2 ${onSuccess ? "p-1" : "rounded-card border border-line bg-white p-4"}`} ref={formRef} onSubmit={(event) => { preserveBeforeSubmit(event); validateRequiredFields(event); }}>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <div className={field}>
          <label htmlFor="nombres">Nombres</label>
          <div className="relative"><User className={icon} aria-hidden="true" /><Input style={pad} id="nombres" name="nombres" placeholder="Ej. María Elena" autoComplete="given-name" minLength={2} maxLength={80} required aria-invalid={!!fieldErrors.nombres} onChange={() => clearFieldError("nombres")} /></div>
          {fieldErrors.nombres && <small className={errorText}>{fieldErrors.nombres}</small>}
        </div>
        <div className={field}>
          <label htmlFor="apellidos">Apellidos</label>
          <div className="relative"><User className={icon} aria-hidden="true" /><Input style={pad} id="apellidos" name="apellidos" placeholder="Ej. Quispe Rojas" autoComplete="family-name" minLength={2} maxLength={80} required aria-invalid={!!fieldErrors.apellidos} onChange={() => clearFieldError("apellidos")} /></div>
          {fieldErrors.apellidos && <small className={errorText}>{fieldErrors.apellidos}</small>}
        </div>
        <div className={`${field} sm:col-span-2`}>
          <label htmlFor="correo">Correo (usuario de acceso)</label>
          <div className="relative"><Mail className={icon} aria-hidden="true" /><Input style={pad} id="correo" name="correo" type="email" placeholder="nombre@dominio.com" autoComplete="email" maxLength={254} required aria-invalid={!!fieldErrors.correo} onChange={() => clearFieldError("correo")} /></div>
          {fieldErrors.correo && <small className={errorText}>{fieldErrors.correo}</small>}
        </div>
        <div className={field}>
          <label htmlFor="password">Contraseña</label>
          <div className="relative"><Lock className={icon} aria-hidden="true" /><Input style={pad} id="password" name="password" type="password" placeholder="Mínimo 8 caracteres" autoComplete="new-password" minLength={8} maxLength={72} required data-valid={passwordsMatch} aria-invalid={!!fieldErrors.password} onChange={(event) => { setPassword(event.target.value); clearFieldError("password"); }} /></div>
          {fieldErrors.password && <small className={errorText}>{fieldErrors.password}</small>}
        </div>
        <div className={field}>
          <label htmlFor="confirmPassword">Confirmar contraseña</label>
          <div className="relative"><Lock className={icon} aria-hidden="true" /><Input style={pad} id="confirmPassword" name="confirmPassword" type="password" placeholder="Repite la contraseña" autoComplete="new-password" minLength={8} maxLength={72} required data-valid={passwordsMatch} aria-invalid={!!fieldErrors.confirmPassword || passwordsMismatch} onChange={(event) => { setConfirmPassword(event.target.value); clearFieldError("confirmPassword"); }} /></div>
          {fieldErrors.confirmPassword && <small className={errorText}>{fieldErrors.confirmPassword}</small>}
          {passwordsMatch && <small className="text-xs font-semibold text-[#4f5c24]" role="status">Las contraseñas coinciden.</small>}
          {passwordsMismatch && <small className={errorText} role="status">Las contraseñas no coinciden.</small>}
        </div>
      </div>

      {(!onSuccess || state.status === "error") && <ToastMessage state={state} />}
      {!onSuccess && state.status === "success" && <Link className="text-sm font-semibold text-sage underline" href="/usuarios">Volver a la lista de usuarios</Link>}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <span className="rounded-full bg-[#e6eef2] px-2.5 py-1 text-xs font-semibold text-sage">Rol: Vendedor</span>
        <div className="flex gap-2">
          {onCancel && <button className="min-h-10 rounded-lg border border-[#d5dae0] bg-white px-4 text-[13px] font-semibold text-ink hover:bg-[#f3f4f6]" type="button" onClick={onCancel}>Cancelar</button>}
          <button className="min-h-10 rounded-lg border-0 bg-sage px-4 text-[13px] font-semibold text-white hover:bg-sage-dark disabled:opacity-60" type="submit" disabled={pending}>{pending ? "Registrando…" : "Registrar vendedor"}</button>
        </div>
      </div>
    </form>
  );
}