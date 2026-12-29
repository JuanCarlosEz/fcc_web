import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ModulePage } from "@/components/module-page";
import { PedidoForm } from "@/components/pedido-form";
import { prisma } from "@/lib/prisma";

export const instant = false;

export default async function NuevoPedidoPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (!["ADMINISTRADOR", "VENDEDOR"].includes(session.user.role)) redirect("/inicio");
  const clients = await prisma.cliente.findMany({
    orderBy: { nombreRazonSocial: "asc" },
    select: { id: true, nombreRazonSocial: true, tipoDocumento: true, numeroDocumento: true },
  });
  return (
    <ModulePage title="Registrar pedido" activeHref="/pedidos" toolbar={<Link className="rounded-md px-3 py-2 text-[13px] font-semibold text-sage no-underline hover:bg-[#f3f4f6]" href="/pedidos">Volver a pedidos</Link>}>
      <PedidoForm clients={clients} />
    </ModulePage>
  );
}
