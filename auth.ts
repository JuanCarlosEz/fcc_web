import NextAuth from "next-auth";
import { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { compare } from "bcryptjs";
import { prisma } from "@/lib/prisma";
import type { Rol } from "@/src/generated/prisma/client";

class DisabledUserCredentialsSignin extends CredentialsSignin {
  code = "user-disabled";
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  pages: { signIn: "/login" },
  session: { strategy: "jwt" },
  providers: [
    Credentials({
      credentials: {
        email: { label: "Correo", type: "email" },
        password: { label: "Contraseña", type: "password" },
      },
      async authorize(credentials) {
        const email = String(credentials.email ?? "").trim().toLowerCase();
        const password = String(credentials.password ?? "");
        if (!email || !password) return null;

        const user = await prisma.usuario.findUnique({ where: { correo: email } });
        if (!user || !(await compare(password, user.passwordHash))) return null;
        if (!user.activo) throw new DisabledUserCredentialsSignin();

        return {
          id: user.id,
          name: `${user.nombre} ${user.apellidos}`.trim(),
          email: user.correo,
          role: user.rol,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = user.role;
        token.userId = user.id;
        token.accountDisabled = false;
      } else if (token.userId) {
        const currentUser = await prisma.usuario.findUnique({
          where: { id: String(token.userId) },
          select: { activo: true, rol: true },
        });
        token.accountDisabled = !currentUser?.activo;
        if (currentUser) token.role = currentUser.rol;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = String(token.userId ?? "");
        session.user.role = token.role as Rol;
        session.user.accountDisabled = Boolean(token.accountDisabled);
      }
      return session;
    },
  },
});
