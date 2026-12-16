import type { Rol } from "./src/generated/prisma/client";

declare module "next-auth" {
  interface User {
    role: Rol;
  }

  interface Session {
    user: {
      id: string;
      role: Rol;
      accountDisabled: boolean;
    } & NonNullable<DefaultSession["user"]>;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    userId?: string;
    role?: Rol;
    accountDisabled?: boolean;
  }
}

import type { DefaultSession } from "next-auth";
