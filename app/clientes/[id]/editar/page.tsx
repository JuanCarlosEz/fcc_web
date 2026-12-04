import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { ClientForm } from "@/components/client-form";
import { ModulePage } from "@/components/module-page";
import { prisma } from "@/lib/prisma";

export const instant = false;

export default async function EditarClientePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== "ADMINISTRADOR" && session.user.role !== "VENDEDOR") {
    redirect("/inicio");
  }

  const { id } = await params;
  const client = await prisma.cliente.findUnique({
    where: { id },
    select: {
      id: true,
      nombreRazonSocial: true,
      tipoDocumento: true,
      numeroDocumento: true,
      telefono: true,
    },
  });
  if (!client) notFound();

  return (
    <ModulePage
      title="Editar cliente"
      activeHref="/clientes"
      subtitle="Actualiza los datos del cliente."
      toolbar={<a className="back-link" href="/clientes">Volver a clientes</a>}
    >
      <ClientForm client={client} />
    </ModulePage>
  );
}
