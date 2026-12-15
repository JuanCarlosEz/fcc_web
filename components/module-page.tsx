import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import { auth, signOut } from "@/auth";
import { ModuleLayoutShell } from "@/components/module-layout-shell";
import { prisma } from "@/lib/prisma";
import { ModuleIcon, type ModuleIconName } from "@/components/module-icon";

const modules = [
  { label: "Inicio", href: "/inicio", icon: "home", adminOnly: false },
  { label: "Clientes", href: "/clientes", icon: "clients", adminOnly: false },
  { label: "Productos", href: "/productos", icon: "products", adminOnly: false },
  { label: "Cotizaciones", href: "/cotizaciones", icon: "quotes", adminOnly: false },
  { label: "Ventas", href: "/ventas", icon: "sales", adminOnly: false },
  { label: "Pedidos", href: "/pedidos", icon: "orders", adminOnly: false },
  { label: "Inventario", href: "/inventario", icon: "inventory", adminOnly: false },
  { label: "Proveedores", href: "/proveedores", icon: "suppliers", adminOnly: true },
  { label: "Caja", href: "/caja", icon: "cash", adminOnly: true },
  { label: "Reportes", href: "/reportes", icon: "reports", adminOnly: true },
  { label: "Usuarios", href: "/usuarios", icon: "users", adminOnly: true },
];

type ModulePageProps = {
  title: string;
  activeHref: string;
  subtitle?: string;
  adminOnly?: boolean;
  hidePageHeading?: boolean;
  children?: ReactNode;
  toolbar?: ReactNode;
};

export function ModulePage(props: ModulePageProps) {
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center p-6 text-sm text-muted" role="status">Cargando módulo…</div>}>
      <ModulePageContent {...props} />
    </Suspense>
  );
}

async function ModulePageContent({
  title,
  activeHref,
  subtitle = "La ruta está protegida por sesión y rol. El contenido del módulo se implementará después.",
  adminOnly = false,
  hidePageHeading = false,
  children,
  toolbar,
}: ModulePageProps) {
  await connection();
  const session = await auth();
  if (!session?.user) redirect("/login");

  const isAdmin = session.user.role === "ADMINISTRADOR";
  if (adminOnly && !isAdmin) redirect("/inicio");

  const visibleModules = modules.filter((module) => isAdmin || !module.adminOnly);
  const stockRows = await prisma.producto.findMany({ select: { id: true, nombre: true, stock: true, stockMinimo: true }, orderBy: { stock: "asc" } });
  const stockAlerts = stockRows.filter((product) => product.stock <= product.stockMinimo);

  const profileName = session.user.name ?? session.user.email ?? "Usuario";
  const initials = profileName.split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toLocaleUpperCase("es-PE")).join("");

  return (
    <ModuleLayoutShell title={title} role={isAdmin ? "Administrador" : "Vendedor"} profileName={profileName} initials={initials || "U"} stockAlerts={stockAlerts.slice(0, 5).map((product) => ({ id: product.id, nombre: product.nombre, stock: product.stock, stockMinimo: product.stockMinimo }))} stockAlertCount={stockAlerts.length} content={
      <section className={`mx-auto w-[calc(100%-2rem)] max-w-7xl py-8 sm:w-[calc(100%-3rem)] sm:py-10 lg:py-12`}>
        {!hidePageHeading && <>
          <p className="mb-2 text-[10px] font-bold tracking-[.16em] text-muted">MÓDULO</p>
          <div className="module-title-row flex flex-wrap items-center justify-between gap-4">
            <h1 className="m-0 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{title}</h1>
            {toolbar}
          </div>
          <p className="dashboard-subtitle mb-7 mt-2 max-w-3xl text-sm leading-6 text-muted">{subtitle}</p>
        </>}
        {children ?? (
          <article className="flex items-center gap-4 rounded-xl border border-stone-200 bg-ivory p-5 shadow-sm">
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-oak/30 font-serif text-lg text-walnut" aria-hidden="true">{title.slice(0, 1)}</span>
            <div>
              <strong className="text-sm font-semibold text-ink">Ruta habilitada</strong>
              <p className="mt-1 text-sm text-muted">Tu rol tiene acceso a este módulo.</p>
            </div>
          </article>
        )}
      </section>
    } sidebar={
      <aside className="flex h-full min-h-0 w-full flex-col overflow-hidden bg-walnut px-4 py-5 text-white sm:px-5">
        <Link className="flex min-h-11 items-center gap-2.5 px-2 font-serif text-lg font-semibold text-white no-underline" href="/inicio">
          <span className="grid size-8 place-items-center rounded-lg bg-oak font-serif text-base text-walnut">M</span> Mueblería
        </Link>
        <p className="mb-2 mt-8 px-2 text-[10px] font-bold tracking-[.16em] text-white/60">MENÚ PRINCIPAL</p>
        <nav className="grid min-h-0 flex-1 content-start gap-1 overflow-y-auto" aria-label="Módulos">
          {visibleModules.map((module) => (
            <Link
              key={module.href}
              className={`flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm text-white/85 transition-colors hover:bg-white/10 ${activeHref === module.href ? "bg-ivory font-semibold !text-walnut" : ""}`}
              href={module.href}
              aria-current={activeHref === module.href ? "page" : undefined}
            >
              <ModuleIcon name={module.icon as ModuleIconName} className="size-4 shrink-0" />
              {module.label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto grid gap-3 border-t border-white/15 pt-4">
          <div className="grid min-w-0 gap-1">
              <strong className="truncate text-xs font-semibold text-white">{session.user.name ?? session.user.email}</strong>
              <span className="text-[11px] text-white/60">{isAdmin ? "Administrador" : "Vendedor"}</span>
          </div>
          <form action={async () => { "use server"; await signOut({ redirectTo: "/login" }); }}>
            <button className="signout-button inline-flex min-h-10 w-full items-center justify-center rounded-lg border border-white/20 bg-transparent px-3 text-sm font-medium text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-oak" type="submit">Cerrar sesión</button>
          </form>
        </div>
      </aside>
    } />
  );
}
