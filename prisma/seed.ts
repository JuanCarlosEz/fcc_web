import "dotenv/config";
import { hash } from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, Rol } from "../src/generated/prisma/client";

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;
const connectionString = process.env.DATABASE_URL;

if (!email || !password || !connectionString) {
  throw new Error("Define DATABASE_URL, ADMIN_EMAIL y ADMIN_PASSWORD en .env");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

try {
  const passwordHash = await hash(password, 12);
  const admin = await prisma.usuario.upsert({
    where: { correo: email },
    update: { nombre: "Administrador de prueba", passwordHash, rol: Rol.ADMINISTRADOR },
    create: {
      nombre: "Administrador de prueba",
      correo: email,
      passwordHash,
      rol: Rol.ADMINISTRADOR,
    },
  });
  console.log(`Administrador listo: ${admin.correo} (${admin.rol})`);
} finally {
  await prisma.$disconnect();
}
