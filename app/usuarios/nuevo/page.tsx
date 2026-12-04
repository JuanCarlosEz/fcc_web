import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ModulePage } from "@/components/module-page";
import { VendorRegistrationForm } from "@/components/vendor-registration-form";

export const instant = false;

export default async function NuevoVendedorPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== "ADMINISTRADOR") redirect("/inicio");

  return (
    <ModulePage
      title="Nuevo vendedor"
      activeHref="/usuarios"
      adminOnly
      subtitle="Completa los datos para crear un acceso de vendedor."
      toolbar={
        <a className="rounded-lg px-3 py-2 text-sm font-semibold text-sage hover:bg-sage/5" href="/usuarios">Volver a usuarios</a>
      }
    >
      <VendorRegistrationForm />
    </ModulePage>
  );
}
