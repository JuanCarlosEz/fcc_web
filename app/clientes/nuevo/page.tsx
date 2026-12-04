import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ClientForm } from "@/components/client-form";
import { ModulePage } from "@/components/module-page";

export const instant = false;

export default async function NuevoClientePage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== "ADMINISTRADOR" && session.user.role !== "VENDEDOR") {
    redirect("/inicio");
  }

  return (
    <ModulePage
      title="Nuevo cliente"
      activeHref="/clientes"
      subtitle="Ingresa los datos obligatorios del cliente."
      toolbar={<a className="back-link" href="/clientes">Volver a clientes</a>}
    >
      <ClientForm />
    </ModulePage>
  );
}
