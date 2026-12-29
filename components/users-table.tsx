"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateUserStatusAction } from "@/app/usuarios/actions";
import { ActionDialog } from "@/components/action-dialog";
import { useToast } from "@/components/toast-provider";
import { Search, CircleCheck, CircleX, Activity } from "lucide-react";

type UserActivity = {
  salesCount: number;
  salesAmount: string;
  quotesCount: number;
  quotesAmount: string;
  ordersCount: number;
  ordersAmount: string;
  recent: { id: string; tipo: string; codigo: string; cliente: string; fecha: string; importe: string }[];
};

type UserRow = {
  id: string;
  nombre: string;
  apellidos: string;
  correo: string;
  rol: "ADMINISTRADOR" | "VENDEDOR";
  activo: boolean;
  activity: UserActivity;
};

export function UsersTable({ users, currentUserId }: { users: UserRow[]; currentUserId: string }) {
  const router = useRouter();
  const [nameFilter, setNameFilter] = useState("");
  const [roleFilter, setRoleFilter] = useState("TODOS");
  const [statusFilter, setStatusFilter] = useState("TODOS");
  const [pendingUserId, setPendingUserId] = useState<string | null>(null);
  const [selectedUser, setSelectedUser] = useState<UserRow | null>(null);
  const pushToast = useToast();
  const [isPending, startTransition] = useTransition();

  const filteredUsers = useMemo(() => {
    const query = nameFilter.trim().toLocaleLowerCase();
    return users.filter((user) => {
      const fullName = `${user.nombre} ${user.apellidos}`.trim().toLocaleLowerCase();
      const matchesName = !query || fullName.includes(query);
      const matchesRole = roleFilter === "TODOS" || user.rol === roleFilter;
      const matchesStatus = statusFilter === "TODOS" || (statusFilter === "ACTIVO" ? user.activo : !user.activo);
      return matchesName && matchesRole && matchesStatus;
    });
  }, [users, nameFilter, roleFilter, statusFilter]);

  function changeStatus(user: UserRow) {
    const nextActive = !user.activo;
    setPendingUserId(user.id);
    startTransition(async () => {
      const result = await updateUserStatusAction(user.id, nextActive);
      pushToast(result.ok ? "success" : "error", result.message);
      setPendingUserId(null);
      if (result.ok) router.refresh();
    });
  }

  if (users.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-stone-300 bg-ivory p-8 text-center">
        <strong className="text-sm font-semibold text-ink">Aún no hay usuarios registrados.</strong>
        <p className="mb-0 mt-2 text-sm text-muted">Usa “Agregar nuevo vendedor” para crear el primer acceso.</p>
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-1 items-end gap-3 rounded-xl border border-line bg-white p-3 sm:grid-cols-2 sm:p-4 lg:grid-cols-[minmax(220px,1fr)_minmax(150px,auto)_minmax(150px,auto)_auto]" aria-label="Filtros de usuarios">
        <div className="grid min-w-0 gap-1.5 text-xs font-semibold text-ink">
          <label htmlFor="filter-name">Buscar por nombre</label>
          <span className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" /><input
            className="h-10 w-full min-w-0 rounded-lg border border-line bg-[#fbfcfb] pl-9 pr-3 text-sm font-normal text-ink outline-none transition focus:border-sage focus:bg-white focus:ring-2 focus:ring-sage/15"
            id="filter-name"
            type="search"
            placeholder="Escribe un nombre…"
            value={nameFilter}
            onChange={(event) => setNameFilter(event.target.value)}
          /></span>
        </div>
        <div className="grid min-w-0 gap-1.5 text-xs font-semibold text-ink">
          <label htmlFor="filter-role">Rol</label>
          <select className="h-10 min-w-0 rounded-lg border border-line bg-[#fbfcfb] px-3 text-sm font-normal text-ink outline-none transition focus:border-sage focus:bg-white focus:ring-2 focus:ring-sage/15" id="filter-role" value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)}>
            <option value="TODOS">Todos</option>
            <option value="ADMINISTRADOR">Administrador</option>
            <option value="VENDEDOR">Vendedor</option>
          </select>
        </div>
        <div className="grid min-w-0 gap-1.5 text-xs font-semibold text-ink">
          <label htmlFor="filter-status">Estado</label>
          <select className="h-10 min-w-0 rounded-lg border border-line bg-[#fbfcfb] px-3 text-sm font-normal text-ink outline-none transition focus:border-sage focus:bg-white focus:ring-2 focus:ring-sage/15" id="filter-status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="TODOS">Todos</option>
            <option value="ACTIVO">Activo</option>
            <option value="INACTIVO">Inactivo</option>
          </select>
        </div>
        <p className="m-0 pb-2 text-xs text-muted" aria-live="polite">
          {filteredUsers.length} de {users.length} usuarios
        </p>
      </div>

      {filteredUsers.length === 0 ? (
        <div className="rounded-xl border border-dashed border-stone-300 bg-ivory p-8 text-center">
          <strong className="text-sm font-semibold text-ink">No hay usuarios que coincidan con esos filtros.</strong>
          <p className="mb-0 mt-2 text-sm text-muted">Prueba con otro nombre, rol o estado.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-[14px] border border-line bg-ivory shadow-[0_1px_2px_rgba(43,31,22,.04),0_6px_20px_rgba(43,31,22,.05)]">
          <table className="w-full min-w-[720px] border-collapse text-left">
            <thead>
              <tr className="border-b border-line bg-[#f8f9f7] text-[10px] uppercase tracking-[.12em] text-muted">
                <th className="px-4 py-3" scope="col">Nombre completo</th>
                <th className="px-4 py-3" scope="col">Correo / usuario</th>
                <th className="px-4 py-3" scope="col">Rol</th>
                <th className="px-4 py-3" scope="col">Estado</th>
                <th className="px-4 py-3" scope="col">Acción</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((user) => {
                const isSelf = user.id === currentUserId;
                const isChanging = isPending && pendingUserId === user.id;
                return (
                  <tr
                    className="cursor-pointer border-b border-line/70 text-sm text-ink last:border-0 transition-colors hover:bg-sage/[.045] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sage"
                    key={user.id}
                    tabIndex={0}
                    aria-haspopup="dialog"
                    aria-label={`Ver actividad de ${user.nombre} ${user.apellidos}`}
                    onClick={() => setSelectedUser(user)}
                    onKeyDown={(event) => {
                      if ((event.key === "Enter" || event.key === " ") && !(event.target instanceof HTMLElement && event.target.closest("button"))) {
                        event.preventDefault();
                        setSelectedUser(user);
                      }
                    }}
                  >
                    <td className="px-4 py-3 font-semibold text-ink" data-label="Nombre completo">{`${user.nombre} ${user.apellidos}`.trim()}</td>
                    <td className="px-4 py-3 text-muted" data-label="Correo / usuario">{user.correo}</td>
                    <td className="px-4 py-3" data-label="Rol">
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${user.rol === "ADMINISTRADOR" ? "bg-oak/30 text-walnut" : "bg-sage/10 text-sage"}`}>
                        {user.rol === "ADMINISTRADOR" ? "Administrador" : "Vendedor"}
                      </span>
                    </td>
                    <td className="px-4 py-3" data-label="Estado">
                      <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${user.activo ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
                        {user.activo ? <CircleCheck className="size-3.5" aria-hidden="true" /> : <CircleX className="size-3.5" aria-hidden="true" />}
                        {user.activo ? "Activo" : "Inactivo"}
                      </span>
                    </td>
                    <td className="px-4 py-3" data-label="Acción">
                      <button
                        className={`min-h-9 rounded-lg border px-3 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${user.activo ? "border-red-200 bg-white text-red-700 hover:bg-red-50" : "border-emerald-200 bg-white text-emerald-700 hover:bg-emerald-50"}`}
                        type="button"
                        onClick={(event) => { event.stopPropagation(); changeStatus(user); }}
                        disabled={isPending || isSelf}
                        title={isSelf ? "No puedes desactivar tu propia cuenta" : undefined}
                      >
                        {isChanging ? "Guardando…" : user.activo ? "Desactivar" : "Activar"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ActionDialog
        eyebrow={selectedUser?.rol === "ADMINISTRADOR" ? "Administrador" : "Vendedor"}
        title={selectedUser ? `Actividad de ${selectedUser.nombre} ${selectedUser.apellidos}`.trim() : "Actividad del usuario"}
        description="Totales acumulados y las últimas operaciones comerciales registradas."
        open={selectedUser !== null}
        onOpenChange={(open) => { if (!open) setSelectedUser(null); }}
      >
        {() => selectedUser ? (
          <div className="grid gap-5">
            <section className="grid grid-cols-1 gap-3 sm:grid-cols-3" aria-label="Totales de actividad comercial">
              {[
                { label: "Ventas", count: selectedUser.activity.salesCount, amount: selectedUser.activity.salesAmount },
                { label: "Cotizaciones", count: selectedUser.activity.quotesCount, amount: selectedUser.activity.quotesAmount },
                { label: "Pedidos", count: selectedUser.activity.ordersCount, amount: selectedUser.activity.ordersAmount },
              ].map((total) => (
                <article className="grid gap-1 rounded-xl border border-line bg-white p-3" key={total.label}>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted">{total.label}</span>
                  <strong className="text-xl font-semibold text-sage">{total.count}</strong>
                  <span className="text-xs text-muted">Importe: {total.amount}</span>
                </article>
              ))}
            </section>
            <section aria-labelledby={`user-activity-${selectedUser.id}`}>
              <h3 className="mb-3 mt-0 flex items-center gap-2 text-sm font-semibold text-ink" id={`user-activity-${selectedUser.id}`}><Activity className="size-4 text-sage" aria-hidden="true" />Últimas acciones</h3>
              {selectedUser.activity.recent.length ? (
                <ol className="m-0 grid list-none gap-2 p-0">
                  {selectedUser.activity.recent.map((action) => (
                    <li className="grid gap-2 rounded-xl border border-line bg-white p-3 transition-colors hover:bg-[#fbfcfb] sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center" key={action.id}>
                      <div className="min-w-0">
                        <p className="m-0 text-sm font-semibold text-ink">{action.tipo} · {action.codigo}</p>
                        <p className="mb-0 mt-1 truncate text-xs text-muted">Cliente: {action.cliente}</p>
                        <p className="mb-0 mt-1 text-xs text-muted">{action.fecha}</p>
                      </div>
                      {action.importe && <strong className="text-sm font-semibold text-sage">{action.importe}</strong>}
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="m-0 rounded-xl border border-dashed border-stone-300 bg-ivory p-5 text-center text-sm text-muted">Este usuario todavía no tiene acciones comerciales registradas.</p>
              )}
            </section>
          </div>
        ) : null}
      </ActionDialog>
    </div>
  );
}
