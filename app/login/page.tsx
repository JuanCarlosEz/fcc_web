"use client";

import { useEffect, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/toast-provider";

export default function LoginPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [disabledMessage, setDisabledMessage] = useState(false);
  const pushToast = useToast();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("reason") === "disabled") {
      setDisabledMessage(true);
      window.history.replaceState(null, "", "/login");
    }
  }, []);

  async function handleSubmit(formData: FormData) {
    setLoading(true);
    const result = await signIn("credentials", {
      email: formData.get("email"),
      password: formData.get("password"),
      redirect: false,
    });
    setLoading(false);

    if (result?.error) {
      if (result.code === "user-disabled") {
        setDisabledMessage(true);
        return;
      }
      setDisabledMessage(false);
      pushToast("error", "Correo o contraseña incorrectos.");
      return;
    }

    router.replace("/inicio");
    router.refresh();
  }

  return (
    <main className="login-shell grid min-h-screen place-items-center overflow-hidden bg-[radial-gradient(ellipse_at_12%_15%,rgba(216,195,163,.42),transparent_33%),radial-gradient(ellipse_at_88%_82%,rgba(89,114,97,.13),transparent_34%),linear-gradient(135deg,#f4f6f3,#eee9df)] p-4 sm:p-7">
      <section className="login-card w-full max-w-md rounded-2xl border border-sage/15 bg-ivory p-7 shadow-2xl sm:p-10" aria-labelledby="login-title">
        <div className="brand-mark grid size-12 place-items-center rounded-xl bg-walnut font-serif text-2xl text-white shadow-lg" aria-hidden="true">M</div>
        <p className="eyebrow mb-2 mt-6 text-[10px] font-bold tracking-[.16em] text-sage">MUEBLERÍA · SISTEMA DE GESTIÓN</p>
        <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl" id="login-title">Bienvenido de nuevo</h1>
        <p className="login-copy mb-7 mt-2 text-sm text-muted">Ingresa con tu cuenta para continuar.</p>

        {disabledMessage && (
          <p className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm font-medium text-rose-800" role="alert">
            Usuario desactivado. Comunícate con tu administrador.
          </p>
        )}

        <form action={handleSubmit} className="login-form grid gap-2.5">
          <label className="mt-2 text-sm font-medium text-stone-700" htmlFor="email">Correo electrónico</label>
          <input className="h-11 w-full rounded-lg border border-stone-300 bg-white px-3 text-sm text-ink outline-none focus:border-sage focus:ring-2 focus:ring-sage/20" id="email" name="email" type="email" autoComplete="username" required />
          <label className="mt-2 text-sm font-medium text-stone-700" htmlFor="password">Contraseña</label>
          <input className="h-11 w-full rounded-lg border border-stone-300 bg-white px-3 text-sm text-ink outline-none focus:border-sage focus:ring-2 focus:ring-sage/20" id="password" name="password" type="password" autoComplete="current-password" required />
          <button className="primary-button mt-3 inline-flex min-h-11 items-center justify-center rounded-lg bg-sage px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-walnut focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60" type="submit" disabled={loading}>
            {loading ? "Ingresando…" : "Iniciar sesión"}
          </button>
        </form>
        <p className="login-footnote mt-6 border-t border-stone-200 pt-4 text-center text-xs text-muted">Acceso exclusivo para el personal autorizado.</p>
      </section>
    </main>
  );
}
