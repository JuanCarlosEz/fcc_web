"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";

export type ToastKind = "success" | "error" | "info";
type ToastItem = { id: number; kind: ToastKind; message: string };
type ToastContextValue = { pushToast: (kind: ToastKind, message: string) => void };

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(0);

  const dismissToast = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const pushToast = useCallback((kind: ToastKind, message: string) => {
    const id = ++nextId.current;
    setToasts((current) => [...current, { id, kind, message }].slice(-4));
    window.setTimeout(() => dismissToast(id), 5000);
  }, [dismissToast]);

  const context = useMemo(() => ({ pushToast }), [pushToast]);

  return (
    <ToastContext.Provider value={context}>
      {children}
      <div className="pointer-events-none fixed right-4 top-4 z-[2000] grid w-[min(24rem,calc(100vw-2rem))] gap-2" aria-label="Notificaciones" aria-live="polite" aria-relevant="additions text">
        {toasts.map((toast) => (
          <div className={`pointer-events-auto flex items-center gap-3 rounded-xl border p-4 shadow-xl ${toast.kind === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-950" : toast.kind === "error" ? "border-red-200 bg-red-50 text-red-950" : "border-sky-200 bg-sky-50 text-sky-950"}`} key={toast.id} role={toast.kind === "error" ? "alert" : "status"}>
            <span className={`grid size-8 shrink-0 place-items-center rounded-full font-bold ${toast.kind === "success" ? "bg-emerald-100 text-emerald-700" : toast.kind === "error" ? "bg-red-100 text-red-700" : "bg-sky-100 text-sky-700"}`} aria-hidden="true">{toast.kind === "success" ? "✓" : toast.kind === "error" ? "!" : "i"}</span>
            <p className="m-0 min-w-0 flex-1 text-sm font-medium">{toast.message}</p>
            <button type="button" className="grid size-8 shrink-0 place-items-center rounded-md text-lg opacity-70 transition hover:bg-black/5 hover:opacity-100" onClick={() => dismissToast(toast.id)} aria-label="Cerrar notificación">×</button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast debe usarse dentro de ToastProvider.");
  return context.pushToast;
}

export function ToastMessage({ state }: { state: { status: string; message: string } }) {
  const pushToast = useToast();
  useEffect(() => {
    if ((state.status === "success" || state.status === "error") && state.message) {
      pushToast(state.status, state.message);
    }
  }, [state, pushToast]);
  return null;
}

export function ToastRedirect({ state, href }: { state: { status: string; message: string }; href: string }) {
  const pushToast = useToast();
  const router = useRouter();
  const redirected = useRef(false);

  useEffect(() => {
    if ((state.status !== "success" && state.status !== "error") || !state.message) return;
    pushToast(state.status, state.message);
    if (state.status === "success" && !redirected.current) {
      redirected.current = true;
      router.replace(href);
    }
  }, [state, href, pushToast, router]);

  return null;
}

export function ToastNotice({ kind, message, eventKey }: { kind: ToastKind; message: string; eventKey: string }) {
  const pushToast = useToast();
  useEffect(() => {
    if (message) pushToast(kind, message);
  }, [eventKey, kind, message, pushToast]);
  return null;
}
