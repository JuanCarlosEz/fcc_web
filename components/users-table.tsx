"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateUserStatusAction } from "@/app/usuarios/actions";
import { useToast } from "@/components/toast-provider";

type UserRow = {
  id: string;
  nombre: string;
  apellidos: string;
  correo: string;
  rol: "ADMINISTRADOR" | "VENDEDOR";
  activo: boolean;
};

export function UsersTable({ users, currentUserId }: { users: UserRow[]; currentUserId: string }) {
  const router = useRouter();
  const [nameFilter, setNameFilter] = useState("");
  const [roleFilter, setRoleFilter] = useState("TODOS");
  const [statusFilter, setStatusFilter] = useState("TODOS");
  const [pendingUserId, setPendingUserId] = useState<string | null>(null);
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
      <div className="grid grid-cols-1 items-end gap-3 rounded-xl border border-stone-200 bg-ivory p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-[minmax(220px,1fr)_minmax(150px,auto)_minmax(150px,auto)_auto]" aria-label="Filtros de usuarios">
        <div className="grid min-w-0 gap-1.5 text-xs font-semibold text-stone-600">
          <label htmlFor="filter-name">Buscar por nombre</label>
          <input
            className="h-10 w-full min-w-0 rounded-lg border border-stone-300 bg-white px-3 text-sm font-normal text-ink outline-none focus:border-sage focus:ring-2 focus:ring-sage/20"
            id="filter-name"
            type="search"
            placeholder="Escribe un nombre…"
            value={nameFilter}
            onChange={(event) => setNameFilter(event.target.value)}
          />
        </div>
        <div className="grid min-w-0 gap-1.5 text-xs font-semibold text-stone-600">
          <label htmlFor="filter-role">Rol</label>
          <select className="h-10 min-w-0 rounded-lg border border-stone-300 bg-white px-3 text-sm font-normal text-ink outline-none focus:border-sage focus:ring-2 focus:ring-sage/20" id="filter-role" value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)}>
            <option value="TODOS">Todos</option>
            <option value="ADMINISTRADOR">Administrador</option>
            <option value="VENDEDOR">Vendedor</option>
          </select>
        </div>
        <div className="grid min-w-0 gap-1.5 text-xs font-semibold text-stone-600">
          <label htmlFor="filter-status">Estado</label>
          <select className="h-10 min-w-0 rounded-lg border border-stone-300 bg-white px-3 text-sm font-normal text-ink outline-none focus:border-sage focus:ring-2 focus:ring-sage/20" id="filter-status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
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
        <div className="overflow-x-auto rounded-xl border border-stone-200 bg-ivory shadow-sm">
          <table className="w-full min-w-[720px] border-collapse text-left">
            <thead>
              <tr className="border-b border-stone-200 bg-stone-50 text-[10px] uppercase tracking-wider text-muted">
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
                  <tr className="border-b border-stone-100 text-sm text-stone-700 last:border-0 hover:bg-sage/5" key={user.id}>
                    <td className="px-4 py-3 font-semibold text-ink" data-label="Nombre completo">{`${user.nombre} ${user.apellidos}`.trim()}</td>
                    <td className="px-4 py-3 text-muted" data-label="Correo / usuario">{user.correo}</td>
                    <td className="px-4 py-3" data-label="Rol">
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${user.rol === "ADMINISTRADOR" ? "bg-oak/30 text-walnut" : "bg-sage/10 text-sage"}`}>
                        {user.rol === "ADMINISTRADOR" ? "Administrador" : "Vendedor"}
                      </span>
                    </td>
                    <td className="px-4 py-3" data-label="Estado">
                      <span className={`inline-flex items-center gap-2 text-xs font-semibold ${user.activo ? "text-emerald-700" : "text-red-700"}`}>
                        <span className={`size-2 rounded-full ${user.activo ? "bg-emerald-500" : "bg-red-500"}`} aria-hidden="true" />
                        {user.activo ? "Activo" : "Inactivo"}
                      </span>
                    </td>
                    <td className="px-4 py-3" data-label="Acción">
                      <button
                        className={`min-h-9 rounded-lg border px-3 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${user.activo ? "border-red-200 bg-white text-red-700 hover:bg-red-50" : "border-emerald-200 bg-white text-emerald-700 hover:bg-emerald-50"}`}
                        type="button"
                        onClick={() => changeStatus(user)}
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
    </div>
  );
}
