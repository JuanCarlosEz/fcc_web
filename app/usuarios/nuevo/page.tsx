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
      toolbar={
        <a className="rounded-lg border border-[#d5dae0] bg-white px-3 py-2 text-xs font-semibold text-sage no-underline hover:bg-[#f3f4f6]" href="/usuarios">Volver a usuarios</a>
      }
    >
      <VendorRegistrationForm />
    </ModulePage>
  );
}
