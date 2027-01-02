"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateUserStatusAction } from "@/app/usuarios/actions";
import { ActionDialog } from "@/components/action-dialog";
import { useToast } from "@/components/toast-provider";
import { Activity, ChevronDown, CircleCheck, CircleDot, CircleX, Search, ShieldCheck, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { TablePagination } from "@/components/table-pagination";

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
  const [page, setPage] = useState(1);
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

  const current = Math.min(page, Math.max(1, Math.ceil(filteredUsers.length / 10)));
  const visible = filteredUsers.slice((current - 1) * 10, current * 10);
  const hasFilters = Boolean(nameFilter || roleFilter !== "TODOS" || statusFilter !== "TODOS");
  const th = "px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[.08em] text-muted";
  const iconLeft = "pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8b9298]";
  const iconRight = "pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-[#8b9298]";
  const pad = { paddingLeft: "2.25rem", paddingRight: "2.25rem" };


  return (
    <div className="grid min-w-0 gap-2">


      <div className="flex flex-col gap-2 lg:flex-row lg:items-center" role="search" aria-label="Filtros de usuarios">
        <div className="relative min-w-0 flex-1">
          <Search className={iconLeft} strokeWidth={1.75} aria-hidden="true" />
          <Input aria-label="Buscar por nombre" style={{ paddingLeft: "2.25rem" }} type="search" placeholder="Buscar por nombre…" value={nameFilter} onChange={(event) => { setNameFilter(event.target.value); setPage(1); }} />
        </div>
        <div className="relative lg:w-52">
          <ShieldCheck className={iconLeft} strokeWidth={1.75} aria-hidden="true" />
          <Select aria-label="Rol" style={pad} value={roleFilter} onChange={(event) => { setRoleFilter(event.target.value); setPage(1); }}>
            <option value="TODOS">Todos los roles</option>
            <option value="ADMINISTRADOR">Administrador</option>
            <option value="VENDEDOR">Vendedor</option>
          </Select>
          <ChevronDown className={iconRight} strokeWidth={1.75} aria-hidden="true" />
        </div>
        <div className="relative lg:w-52">
          <CircleDot className={iconLeft} strokeWidth={1.75} aria-hidden="true" />
          <Select aria-label="Estado" style={pad} value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}>
            <option value="TODOS">Todos los estados</option>
            <option value="ACTIVO">Activo</option>
            <option value="INACTIVO">Inactivo</option>
          </Select>
          <ChevronDown className={iconRight} strokeWidth={1.75} aria-hidden="true" />
        </div>
        {hasFilters && <button className="inline-flex h-10 shrink-0 items-center justify-center gap-1 rounded-lg border-0 bg-transparent px-2.5 text-xs font-semibold text-sage hover:bg-sage/10" type="button" onClick={() => { setNameFilter(""); setRoleFilter("TODOS"); setStatusFilter("TODOS"); setPage(1); }}><X className="size-3.5" aria-hidden="true" /> Limpiar</button>}
      </div>

      {!filteredUsers.length ? (
        <div className="rounded-card border border-dashed border-line bg-white px-5 py-8 text-center text-sm font-semibold text-ink">{users.length ? "No hay usuarios que coincidan" : "Aún no hay usuarios"}</div>
      ) : (
        <div className="overflow-hidden rounded-card border border-line bg-white shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left">
              <thead><tr className="border-b border-line bg-[#f8f9fa]"><th className={th}>Usuario</th><th className={th}>Correo</th><th className={th}>Rol</th><th className={th}>Estado</th><th className={th}>Acción</th></tr></thead>
              <tbody>{visible.map((user) => {
                const isSelf = user.id === currentUserId;
                const isChanging = isPending && pendingUserId === user.id;
                return (
                  <tr className="cursor-pointer border-b border-line/70 text-[13px] text-ink/80 last:border-0 hover:bg-[#f8f9fa] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sage" key={user.id} tabIndex={0} aria-haspopup="dialog" aria-label={`Ver actividad de ${user.nombre} ${user.apellidos}`} onClick={() => setSelectedUser(user)} onKeyDown={(event) => { if ((event.key === "Enter" || event.key === " ") && !(event.target instanceof HTMLElement && event.target.closest("button"))) { event.preventDefault(); setSelectedUser(user); } }}>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-3">
                        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#e6eef2] text-xs font-semibold text-sage" aria-hidden="true">{user.nombre.trim().charAt(0).toUpperCase()}</span>
                        <span className="font-semibold text-ink">{`${user.nombre} ${user.apellidos}`.trim()}</span>
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-xs text-muted">{user.correo}</td>
                    <td className="px-4 py-2.5"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${user.rol === "ADMINISTRADOR" ? "bg-[#f6ead3] text-[#85591c]" : "bg-[#e6eef2] text-sage"}`}>{user.rol === "ADMINISTRADOR" ? "Administrador" : "Vendedor"}</span></td>
                    <td className="px-4 py-2.5"><span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${user.activo ? "bg-[#e8eed6] text-[#4f5c24]" : "bg-[#f8e8e2] text-mahogany"}`}>{user.activo ? "Activo" : "Inactivo"}</span></td>
                    <td className="px-4 py-2.5">
                      <button className={`inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#d5dae0] bg-white px-3 text-xs font-semibold disabled:opacity-40 ${user.activo ? "text-mahogany hover:bg-mahogany/5" : "text-[#4f5c24] hover:bg-[#e8eed6]"}`} type="button" onClick={(event) => { event.stopPropagation(); changeStatus(user); }} disabled={isPending || isSelf} title={isSelf ? "No puedes desactivar tu propia cuenta" : undefined}>
                        {user.activo ? <CircleX className="size-3.5" aria-hidden="true" /> : <CircleCheck className="size-3.5" aria-hidden="true" />}
                        {isChanging ? "Guardando…" : user.activo ? "Desactivar" : "Activar"}
                      </button>
                    </td>
                  </tr>
                );
              })}</tbody>
            </table>
          </div>
          <TablePagination page={current} total={filteredUsers.length} pageSize={10} onChange={setPage} />
        </div>
      )}

      <ActionDialog eyebrow="" title={selectedUser ? `${selectedUser.nombre} ${selectedUser.apellidos}`.trim() : "Actividad"} description="" open={selectedUser !== null} onOpenChange={(open) => { if (!open) setSelectedUser(null); }}>
        {() => selectedUser ? (
          <div className="grid gap-2">
            <section className="grid grid-cols-3 divide-x divide-line rounded-lg bg-[#f8f9fa] p-3" aria-label="Totales">
              {[
                { label: "Ventas", count: selectedUser.activity.salesCount, amount: selectedUser.activity.salesAmount },
                { label: "Cotizaciones", count: selectedUser.activity.quotesCount, amount: selectedUser.activity.quotesAmount },
                { label: "Pedidos", count: selectedUser.activity.ordersCount, amount: selectedUser.activity.ordersAmount },
              ].map((total) => (
                <div className="min-w-0 px-3 first:pl-0" key={total.label}>
                  <p className="m-0 text-[11px] font-semibold uppercase tracking-[.08em] text-muted">{total.label}</p>
                  <strong className="text-base font-semibold text-sage">{total.count}</strong>
                  <p className="m-0 text-xs text-muted">{total.amount}</p>
                </div>
              ))}
            </section>
            <h3 className="m-0 flex items-center gap-2 text-[13px] font-semibold text-ink"><Activity className="size-4 text-sage" aria-hidden="true" />Últimas acciones</h3>
            {selectedUser.activity.recent.length ? (
              <ol className="m-0 grid max-h-72 list-none divide-y divide-line overflow-y-auto rounded-lg border border-line p-0">
                {selectedUser.activity.recent.map((action) => (
                  <li className="flex items-center justify-between gap-3 px-3 py-2" key={action.id}>
                    <div className="min-w-0">
                      <p className="m-0 text-[13px] font-semibold text-ink">{action.tipo} · {action.codigo}</p>
                      <p className="m-0 truncate text-xs text-muted">{action.cliente} · {action.fecha}</p>
                    </div>
                    {action.importe && <strong className="whitespace-nowrap text-[13px] font-semibold text-sage">{action.importe}</strong>}
                  </li>
                ))}
              </ol>
            ) : <p className="m-0 text-xs text-muted">Sin acciones registradas.</p>}
          </div>
        ) : null}
      </ActionDialog>
    </div>
  );
}