import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ModulePage } from "@/components/module-page";
import { UsersTable } from "@/components/users-table";
import { prisma } from "@/lib/prisma";

export const instant = false;

export default async function UsuariosPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== "ADMINISTRADOR") redirect("/inicio");

  const users = await prisma.usuario.findMany({
    select: {
      id: true,
      nombre: true,
      apellidos: true,
      correo: true,
      rol: true,
      activo: true,
    },
    orderBy: [{ rol: "asc" }, { nombre: "asc" }, { apellidos: "asc" }],
  });

  return (
    <ModulePage
      title="Usuarios"
      activeHref="/usuarios"
      adminOnly
      subtitle="Consulta los accesos del sistema y el estado de cada usuario."
      toolbar={
        <Link className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-sage px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-walnut focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2" href="/usuarios/nuevo">
          <span aria-hidden="true">+</span> Agregar nuevo vendedor
        </Link>
      }
    >
      <UsersTable users={users} currentUserId={session.user.id} />
    </ModulePage>
  );
}
