import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import { LogOut, Sofa } from "lucide-react";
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
    <Suspense fallback={<div className="grid min-h-screen place-items-center bg-fresno p-6 text-sm text-muted" role="status">Cargando…</div>}>
      <ModulePageContent {...props} />
    </Suspense>
  );
}

async function ModulePageContent({
  title,
  activeHref,
  subtitle = "",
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

  const roleLabel = isAdmin ? "Administrador" : "Vendedor";
  const visibleModules = modules.filter((module) => isAdmin || !module.adminOnly);
  const generalModules = visibleModules.filter((module) => !module.adminOnly);
  const adminModules = visibleModules.filter((module) => module.adminOnly);
  const currentModule = modules.find((module) => module.href === activeHref);

  const stockRows = await prisma.producto.findMany({ select: { id: true, nombre: true, stock: true, stockMinimo: true }, orderBy: { stock: "asc" } });
  const stockAlerts = stockRows.filter((product) => product.stock <= product.stockMinimo);

  const profileName = session.user.name ?? session.user.email ?? "Usuario";
  const initials = profileName.split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toLocaleUpperCase("es-PE")).join("") || "U";

  const renderNav = (items: typeof modules) =>
    items.map((module) => {
      const active = activeHref === module.href;
      return (
        <Link
          key={module.href}
          href={module.href}
          title={module.label}
          aria-label={module.label}
          aria-current={active ? "page" : undefined}
          className={`group relative flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold no-underline transition-colors group-data-[collapsed=true]/side:justify-center group-data-[collapsed=true]/side:px-0 ${
            active ? "bg-sage/10 text-sage" : "text-ink/75 hover:bg-fresno hover:text-ink"
          }`}
        >
          <ModuleIcon name={module.icon as ModuleIconName} className={`size-5 shrink-0 transition-colors ${active ? "text-sage" : "text-muted group-hover:text-ink"}`} />
          <span className="truncate group-data-[collapsed=true]/side:hidden">{module.label}</span>
        </Link>
      );
    });

  return (
    <ModuleLayoutShell
      title={title}
      role={roleLabel}
      profileName={profileName}
      initials={initials}
      stockAlerts={stockAlerts.slice(0, 5).map((product) => ({ id: product.id, nombre: product.nombre, stock: product.stock, stockMinimo: product.stockMinimo }))}
      stockAlertCount={stockAlerts.length}
      content={
        <section className="mx-auto w-[calc(100%-2rem)] max-w-7xl py-8 sm:w-[calc(100%-3rem)] sm:py-10 lg:py-12">
          {!hidePageHeading && (
            <header className="mb-8 print:hidden">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="min-w-0">
                  <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[.16em] text-brass">Módulo</p>
                  <h1 className="m-0 text-2xl font-semibold tracking-tight text-ink sm:text-[1.75rem]">{title}</h1>
                </div>
                {toolbar}
              </div>
              {subtitle && <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">{subtitle}</p>}
            </header>
          )}
          {children ?? (
            <article className="flex items-center gap-4 rounded-[14px] border border-line bg-ivory p-5 shadow-[0_1px_2px_rgba(43,31,22,.04),0_6px_20px_rgba(43,31,22,.05)]">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-oak/30 text-walnut" aria-hidden="true">
                {currentModule ? <ModuleIcon name={currentModule.icon as ModuleIconName} /> : null}
              </span>
              <div>
                <strong className="text-sm font-semibold text-ink">Módulo habilitado</strong>
                <p className="mt-0.5 text-sm text-muted">Tu rol tiene acceso a esta sección.</p>
              </div>
            </article>
          )}
        </section>
      }
      sidebar={
        <aside className="flex h-full min-h-0 w-full flex-col overflow-hidden rounded-2xl border border-line/70 bg-ivory px-3 py-5 text-ink shadow-card">
          <Link className="flex min-h-11 items-center gap-3 px-3 text-ink no-underline group-data-[collapsed=true]/side:justify-center group-data-[collapsed=true]/side:px-0" href="/inicio" title="Mueblería">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-sage text-white shadow-sm">
              <Sofa className="size-5" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <span className="grid leading-tight group-data-[collapsed=true]/side:hidden">
              <span className="text-[15px] font-bold tracking-tight">Mueblería</span>
              <span className="text-[11px] font-medium text-muted">Gestión comercial</span>
            </span>
          </Link>

          <nav className="mt-7 flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden group-data-[collapsed=true]/side:mt-14 group-data-[collapsed=true]/side:gap-3" aria-label="Módulos">
            <div className="grid gap-1">
              <p className="mb-1 px-3 text-[11px] font-bold uppercase tracking-[.14em] text-muted group-data-[collapsed=true]/side:hidden">Operación</p>
              {renderNav(generalModules)}
            </div>
            {adminModules.length > 0 && (
              <>
                <div className="mx-2 hidden h-px bg-line group-data-[collapsed=true]/side:block" aria-hidden="true" />
                <div className="grid gap-1">
                  <p className="mb-1 px-3 text-[11px] font-bold uppercase tracking-[.14em] text-muted group-data-[collapsed=true]/side:hidden">Administración</p>
                  {renderNav(adminModules)}
                </div>
              </>
            )}
          </nav>

          <div className="mt-4 flex items-center gap-3 border-t border-line px-1 pt-4 group-data-[collapsed=true]/side:flex-col group-data-[collapsed=true]/side:gap-2 group-data-[collapsed=true]/side:px-0">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-oak/30 text-xs font-bold text-walnut ring-1 ring-oak/50" aria-hidden="true">{initials}</span>
            <div className="grid min-w-0 flex-1 leading-tight group-data-[collapsed=true]/side:hidden">
              <strong className="truncate text-[13px] font-semibold text-ink">{profileName}</strong>
              <span className="text-[11px] font-medium text-muted">{roleLabel}</span>
            </div>
            <form action={async () => { "use server"; await signOut({ redirectTo: "/login" }); }}>
              <button
                className="grid size-9 place-items-center rounded-lg border-0 bg-transparent text-muted transition-colors hover:bg-fresno hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage"
                type="submit"
                title="Cerrar sesión"
                aria-label="Cerrar sesión"
              >
                <LogOut className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </form>
          </div>
        </aside>
      }
    />
  );
}