import type { Metadata } from "next";
import "./globals.css";
import { ToastProvider } from "@/components/toast-provider";
import { ActiveSessionGuard } from "@/components/active-session-guard";

export const metadata: Metadata = {
  title: "Mueblería | Acceso",
  description: "Sistema de gestión de la mueblería",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body className="min-h-full flex flex-col"><ToastProvider><ActiveSessionGuard />{children}</ToastProvider></body>
    </html>
  );
}
