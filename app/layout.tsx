import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/components/toast-provider";
import { ActiveSessionGuard } from "@/components/active-session-guard";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Mueblería | Acceso", template: "%s | Mueblería" },
  description: "Sistema de gestión de la mueblería",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={inter.variable} suppressHydrationWarning>
      <body className="flex min-h-full flex-col bg-fresno font-sans text-ink antialiased">
        <ToastProvider>
          <ActiveSessionGuard />
          {children}
        </ToastProvider>
      </body>
    </html>
  );
}