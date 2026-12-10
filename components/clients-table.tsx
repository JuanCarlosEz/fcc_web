"use client";

import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState, useTransition } from "react";
import { deleteClientAction } from "@/app/clientes/actions";
import { useToast } from "@/components/toast-provider";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { ClientDetailsDialog, type ClientDetailsValues } from "@/components/client-details-dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { clientDocumentLabel } from "@/lib/client-document";

type ClientRow = ClientDetailsValues;

export function ClientsTable({ clients }: { clients: ClientRow[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [clientToDelete, setClientToDelete] = useState<ClientRow | null>(null);
  const [selectedClient, setSelectedClient] = useState<ClientRow | null>(null);
  const pushToast = useToast();
  const [search, setSearch] = useState("");
  const [documentFilter, setDocumentFilter] = useState("TODOS");
  const closeClientDetails = useCallback(() => setSelectedClient(null), []);
  const requestClientDelete = useCallback((client: ClientRow) => {
    setSelectedClient(null);
    setClientToDelete(client);
  }, []);
  const activeClient = selectedClient ? clients.find((client) => client.id === selectedClient.id) ?? selectedClient : null;

  const filteredClients = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return clients.filter((client) => {
      const matchesSearch =
        !query ||
        client.nombreRazonSocial.toLocaleLowerCase().includes(query) ||
        client.telefono.toLocaleLowerCase().includes(query);
      const matchesDocument = documentFilter === "TODOS" || client.tipoDocumento === documentFilter;
      return matchesSearch && matchesDocument;
    });
  }, [clients, search, documentFilter]);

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

  if (clients.length === 0) {
    return (
      <div className="clients-empty-state rounded-xl border border-dashed border-stone-300 bg-white p-8 text-center shadow-sm">
        <strong>Aún no hay clientes registrados.</strong>
        <p>Usa “Agregar cliente” para registrar el primero.</p>
      </div>
    );
  }

  return (
    <div className="clients-list-section grid min-w-0 gap-4">
      <div className="client-filters grid grid-cols-1 items-end gap-4 rounded-xl border border-stone-200 bg-white p-4 shadow-sm sm:grid-cols-[minmax(0,1fr)_minmax(12rem,auto)] sm:p-5" aria-label="Filtros de clientes">
        <div className="client-filter client-search-filter grid min-w-0 gap-2">
          <label className="text-xs font-semibold text-stone-600" htmlFor="client-search">Buscar por nombre o teléfono</label>
          <Input
            id="client-search"
            className="h-10 w-full rounded-lg border border-stone-300 bg-white px-3 text-sm text-ink outline-none transition placeholder:text-stone-400 focus:border-sage focus:ring-2 focus:ring-sage/20"
            type="search"
            placeholder="Nombre o teléfono…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <div className="client-filter grid min-w-0 gap-2">
          <label className="text-xs font-semibold text-stone-600" htmlFor="client-document-filter">Tipo de documento</label>
          <Select
            id="client-document-filter"
            className="h-10 w-full rounded-lg border border-stone-300 bg-white px-3 text-sm text-ink outline-none transition focus:border-sage focus:ring-2 focus:ring-sage/20"
            value={documentFilter}
            onChange={(event) => setDocumentFilter(event.target.value)}
          >
            <option value="TODOS">Todos</option>
            <option value="DNI">DNI</option>
            <option value="RUC">RUC</option>
            <option value="CARNET_EXTRANJERIA">Carnet de Extranjería</option>
          </Select>
        </div>
        <p className="client-result-count m-0 text-xs text-muted sm:col-span-2 sm:text-right" aria-live="polite">
          {filteredClients.length} de {clients.length} clientes
        </p>
      </div>

      {filteredClients.length === 0 ? (
        <div className="clients-empty-state rounded-xl border border-dashed border-stone-300 bg-white p-8 text-center shadow-sm">
          <strong>No hay clientes que coincidan con esos filtros.</strong>
          <p>Prueba con otro nombre, teléfono o tipo de documento.</p>
        </div>
      ) : (
      <div className="clients-table-wrap overflow-x-auto rounded-xl border border-stone-200 bg-white shadow-sm">
        <table className="clients-table w-full min-w-[38rem] border-collapse text-left">
          <thead className="bg-stone-50">
            <tr className="border-b border-stone-200">
              <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-stone-500 sm:px-5" scope="col">Nombre o razón social</th>
              <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-stone-500 sm:px-5" scope="col">Documento</th>
              <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-stone-500 sm:px-5" scope="col">Teléfono</th>
            </tr>
          </thead>
          <tbody>
            {filteredClients.map((client) => (
              <tr
                key={client.id}
                className="client-selectable-row cursor-pointer border-b border-stone-100 transition-colors hover:bg-stone-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sage last:border-0"
                tabIndex={0}
                aria-haspopup="dialog"
                aria-label={`Ver ficha e historial de ${client.nombreRazonSocial}`}
                onClick={() => setSelectedClient(client)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    setSelectedClient(client);
                  }
                }}
              >
                <td className="px-4 py-4 text-sm font-semibold text-ink sm:px-5" data-label="Nombre o razón social">{client.nombreRazonSocial}</td>
                <td className="px-4 py-4 text-sm text-stone-700 sm:px-5" data-label="Documento">
                  <span className="client-document-value inline-flex items-center gap-2 whitespace-nowrap"><span className="client-document-type inline-flex min-w-10 justify-center rounded-full bg-oak/30 px-2 py-1 text-[10px] font-bold text-walnut">{clientDocumentLabel(client.tipoDocumento)}</span><span>{client.numeroDocumento}</span></span>
                </td>
                <td className="px-4 py-4 text-sm text-stone-700 sm:px-5" data-label="Teléfono">{client.telefono}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      )}
      {activeClient && <ClientDetailsDialog client={activeClient} onClose={closeClientDetails} onDelete={requestClientDelete} />}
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
