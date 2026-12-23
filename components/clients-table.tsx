"use client";

import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState, useTransition } from "react";
import { ArrowUpDown, ChevronDown, Eye, ListFilter, Pencil, Plus, Search, Trash2, UserRound, X } from "lucide-react";import { deleteClientAction } from "@/app/clientes/actions";
import { useToast } from "@/components/toast-provider";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { ClientCreateDialog, ClientEditDialog } from "@/components/client-create-dialog";
import { ClientDetailsDialog, type ClientDetailsValues } from "@/components/client-details-dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { clientDocumentLabel } from "@/lib/client-document";

type ClientRow = ClientDetailsValues;

const btnPrimary = "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-[9px] bg-sage px-4 text-[13px] font-semibold text-white shadow-sm transition-colors hover:bg-sage-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2";
const controlClass = "h-10 min-w-0 rounded-[9px] border border-[#d9d0bd] bg-transparent text-[13px] text-ink outline-none transition placeholder:text-muted/70 focus:border-sage focus:ring-2 focus:ring-sage/20";
const iconBtn = "grid size-8 place-items-center rounded-lg border-0 bg-transparent text-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage";
const iconPad = { paddingLeft: "2.25rem", paddingRight: "2.25rem" } as const;
const iconLeft = "pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8b9298]";
const iconRight = "pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-[#8b9298]";

export function ClientsTable({ clients }: { clients: ClientRow[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [clientToDelete, setClientToDelete] = useState<ClientRow | null>(null);
  const [selectedClient, setSelectedClient] = useState<ClientRow | null>(null);
  const pushToast = useToast();
  const [search, setSearch] = useState("");
  const [documentFilter, setDocumentFilter] = useState("TODOS");
  const [sort, setSort] = useState("AZ");
  const closeClientDetails = useCallback(() => setSelectedClient(null), []);
  const requestClientDelete = useCallback((client: ClientRow) => {
    setSelectedClient(null);
    setClientToDelete(client);
  }, []);
  const activeClient = selectedClient ? clients.find((client) => client.id === selectedClient.id) ?? selectedClient : null;
  const hasFilters = search.trim() !== "" || documentFilter !== "TODOS" || sort !== "AZ";

  const filteredClients = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    const result = clients.filter((client) => {
      const matchesSearch =
        !query ||
        client.nombreRazonSocial.toLocaleLowerCase().includes(query) ||
        client.telefono.toLocaleLowerCase().includes(query) ||
        client.numeroDocumento.toLocaleLowerCase().includes(query);
      const matchesDocument = documentFilter === "TODOS" || client.tipoDocumento === documentFilter;
      return matchesSearch && matchesDocument;
    });
    return [...result].sort((a, b) => {
      if (sort === "ZA") return b.nombreRazonSocial.localeCompare(a.nombreRazonSocial, "es");
      if (sort === "DOC") return a.numeroDocumento.localeCompare(b.numeroDocumento, "es", { numeric: true });
      return a.nombreRazonSocial.localeCompare(b.nombreRazonSocial, "es");
    });
  }, [clients, search, documentFilter, sort]);

  function clearFilters() {
    setSearch("");
    setDocumentFilter("TODOS");
    setSort("AZ");
  }

  function deleteClient(client: ClientRow) {
    startTransition(async () => {
      const result = await deleteClientAction(client.id);
      pushToast(result.ok ? "success" : "error", result.message);
      if (result.ok) {
        setClientToDelete(null);
        router.refresh();
      }
    });
  }

  const addButton = (
    <ClientCreateDialog
      triggerClass={btnPrimary}
      triggerContent={<><Plus className="size-4" strokeWidth={2} aria-hidden="true" /> Agregar cliente</>}
    />
  );

  if (clients.length === 0) {
    return (
      <div className="grid place-items-center gap-3 rounded-card border border-dashed border-line bg-ivory px-6 py-12 text-center shadow-card">
        <span className="grid size-11 place-items-center rounded-xl bg-oak/30 text-walnut" aria-hidden="true"><UserRound className="size-5" strokeWidth={1.75} /></span>
        <div>
          <strong className="block text-sm font-semibold text-ink">Aún no hay clientes registrados</strong>
          <p className="m-0 mt-1 text-xs text-muted">Registra el primero para comenzar.</p>
        </div>
        {addButton}
      </div>
    );
  }

  return (
    <div className="grid min-w-0 gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="m-0 text-lg font-semibold tracking-tight text-ink">Gestión de clientes</h2>
        {addButton}
      </div>

      <div className="flex flex-col gap-2 lg:flex-row lg:items-center" role="search" aria-label="Filtros de clientes">
        <div className="relative min-w-0 flex-1">
          <label className="sr-only" htmlFor="client-search">Buscar cliente</label>
          <Search className={iconLeft} strokeWidth={1.75} aria-hidden="true" />
          <Input id="client-search" style={{ paddingLeft: "2.25rem" }} type="search" placeholder="Buscar por nombre, documento o teléfono…" value={search} onChange={(event) => setSearch(event.target.value)} />
        </div>
        <div className="relative lg:w-56">
          <label className="sr-only" htmlFor="client-document-filter">Tipo de documento</label>
          <ListFilter className={iconLeft} strokeWidth={1.75} aria-hidden="true" />
          <Select id="client-document-filter" style={iconPad} value={documentFilter} onChange={(event) => setDocumentFilter(event.target.value)}>
            <option value="TODOS">Todos los documentos</option>
            <option value="DNI">DNI</option>
            <option value="RUC">RUC</option>
            <option value="CARNET_EXTRANJERIA">Carnet de Extranjería</option>
          </Select>
          <ChevronDown className={iconRight} strokeWidth={1.75} aria-hidden="true" />
        </div>
        <div className="relative lg:w-48">
          <label className="sr-only" htmlFor="client-sort">Ordenar por</label>
          <ArrowUpDown className={iconLeft} strokeWidth={1.75} aria-hidden="true" />
          <Select id="client-sort" style={iconPad} value={sort} onChange={(event) => setSort(event.target.value)}>
            <option value="AZ">Nombre A–Z</option>
            <option value="ZA">Nombre Z–A</option>
            <option value="DOC">N.º de documento</option>
          </Select>
          <ChevronDown className={iconRight} strokeWidth={1.75} aria-hidden="true" />
        </div>
        {hasFilters && (
          <button className="inline-flex h-10 shrink-0 items-center justify-center gap-1 rounded-lg border-0 bg-transparent px-2.5 text-xs font-semibold text-sage transition-colors hover:bg-sage/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage" type="button" onClick={clearFilters}>
            <X className="size-3.5" strokeWidth={2} aria-hidden="true" /> Limpiar
          </button>
        )}
        <span className="shrink-0 px-1 text-xs font-medium tabular-nums text-[#6b7280]" aria-live="polite">{filteredClients.length} de {clients.length}</span>
      </div>

      {filteredClients.length === 0 ? (
        <div className="grid place-items-center gap-1 rounded-card border border-dashed border-line bg-ivory px-6 py-10 text-center">
          <strong className="text-sm font-semibold text-ink">No hay clientes que coincidan</strong>
          <p className="m-0 text-xs text-muted">Prueba con otro nombre, documento o teléfono.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-card border border-line bg-ivory shadow-card">
          <table className="w-full min-w-[40rem] border-collapse text-left">
            <thead>
              <tr className="border-b border-line bg-[#f8f9fa]">
                <th className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[.08em] text-muted" scope="col">Cliente</th>
                <th className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[.08em] text-muted" scope="col">Documento</th>
                <th className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[.08em] text-muted" scope="col">Teléfono</th>
                <th className="w-[1%] px-4 py-2.5 text-right text-[11px] font-semibold uppercase tracking-[.08em] text-muted" scope="col">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filteredClients.map((client) => (
                <tr
                key={client.id}
                className="cursor-pointer border-b border-line/70 transition-colors last:border-0 hover:bg-[#f8f9fa] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sage"
                tabIndex={0}
                aria-haspopup="dialog"
                aria-label={`Ver ficha e historial de ${client.nombreRazonSocial}`}
                onClick={() => setSelectedClient(client)}
                onKeyDown={(event) => {
                  if (event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) {
                    event.preventDefault();
                    setSelectedClient(client);
                  }
                }}
              >
                  <td className="px-4 py-2.5">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#e6eef2] text-xs font-semibold text-sage" aria-hidden="true">{client.nombreRazonSocial.trim().charAt(0).toUpperCase()}</span>
                      <span className="truncate text-[13px] font-semibold text-ink">{client.nombreRazonSocial}</span>
                    </div>
                  </td>
                  <td className="px-4 py-2.5 text-[13px] text-ink/80">
                    <span className="inline-flex items-center gap-2 whitespace-nowrap">
                      <span className="inline-flex min-w-10 justify-center rounded-full bg-sage/10 px-2 py-0.5 text-[11px] font-semibold text-sage">{clientDocumentLabel(client.tipoDocumento)}</span>
                      <span className="tabular-nums">{client.numeroDocumento}</span>
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-[13px] tabular-nums text-ink/80">{client.telefono}</td>
                  <td className="px-4 py-2.5" onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()}>
                    <div className="flex items-center justify-end gap-0.5">
                      <button className={`${iconBtn} hover:bg-sage/10 hover:text-sage`} type="button" title="Ver ficha e historial" aria-label={`Ver ficha de ${client.nombreRazonSocial}`} onClick={() => setSelectedClient(client)}>
                        <Eye className="size-[17px]" strokeWidth={1.75} aria-hidden="true" />
                      </button>
                      <ClientEditDialog
                        client={client}
                        triggerClass={`${iconBtn} hover:bg-oak/30 hover:text-walnut`}
                        triggerContent={<><Pencil className="size-[17px]" strokeWidth={1.75} aria-hidden="true" /><span className="sr-only">Editar {client.nombreRazonSocial}</span></>}
                      />
                      <button className={`${iconBtn} hover:bg-mahogany/10 hover:text-mahogany`} type="button" title="Eliminar" aria-label={`Eliminar a ${client.nombreRazonSocial}`} onClick={() => requestClientDelete(client)}>
                        <Trash2 className="size-[17px]" strokeWidth={1.75} aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeClient && <ClientDetailsDialog client={activeClient} onClose={closeClientDetails} />}
      <ConfirmDialog
        open={Boolean(clientToDelete)}
        title="Eliminar Cliente"
        description={clientToDelete ? `¿Deseas eliminar a ${clientToDelete.nombreRazonSocial}? Esta acción no se puede deshacer.` : "Esta acción no se puede deshacer."}
        confirmLabel="Aceptar"
        pending={isPending}
        onCancel={() => setClientToDelete(null)}
        onConfirm={() => { if (clientToDelete) deleteClient(clientToDelete); }}
      />
    </div>
  );
}