import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ClientsTable } from "@/components/clients-table";
import { ModulePage } from "@/components/module-page";
import { prisma } from "@/lib/prisma";

export const instant = false;

export default async function ClientesPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== "ADMINISTRADOR" && session.user.role !== "VENDEDOR") {
    redirect("/inicio");
  }

  const clients = await prisma.cliente.findMany({
    select: {
      id: true,
      nombreRazonSocial: true,
      tipoDocumento: true,
      numeroDocumento: true,
      telefono: true,
    },
    orderBy: { nombreRazonSocial: "asc" },
  });

  return (
    <ModulePage title="Clientes" activeHref="/clientes" hidePageHeading>
      <ClientsTable clients={clients} />
    </ModulePage>
  );
}
