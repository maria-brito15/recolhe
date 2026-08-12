// types/next-auth.d.ts

import { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: string;
      estabelecimentoId: string | null;
      instituicaoId: string | null;
    } & DefaultSession["user"];
  }

  interface User {
    role: string;
    estabelecimentoId: string | null;
    instituicaoId: string | null;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role: string;
    estabelecimentoId: string | null;
    instituicaoId: string | null;
  }
}
