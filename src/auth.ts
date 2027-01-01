// auth.ts
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { CredentialsSignin } from "next-auth";
import bcrypt from "bcryptjs";
import { LimiteDeTentativas } from "@/lib/http/limite";
import { buscarUsuarioPorEmail } from "./services/usuario.service";
import { registrarLog } from "./services/log.service";

class MuitasTentativasError extends CredentialsSignin {
  code = "muitas_tentativas";
}

const limiteLogin = new LimiteDeTentativas(10, 15 * 60 * 1000);

// Comparado quando o e-mail não existe, para a resposta levar o mesmo tempo nos dois casos.
const HASH_INEXISTENTE = bcrypt.hashSync("conta-inexistente", 12);

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        senha: { label: "Senha", type: "password" },
      },
      async authorize(credentials, request) {
        const email = credentials?.email as string | undefined;
        const senha = credentials?.senha as string | undefined;
        if (!email || !senha) return null;

        const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim();
        const chave = `${email.trim().toLowerCase()}|${ip ?? "local"}`;
        if (limiteLogin.excedido(chave)) throw new MuitasTentativasError();

        const usuario = await buscarUsuarioPorEmail(email);
        const senhaValida = await bcrypt.compare(
          senha,
          usuario?.senhaHash ?? HASH_INEXISTENTE,
        );
        if (!usuario || !senhaValida) {
          limiteLogin.registrar(chave);
          return null;
        }
        limiteLogin.limpar(chave);

        return {
          id: usuario.id,
          name: usuario.nome,
          email: usuario.email,
          role: usuario.role,
          estabelecimentoId: usuario.estabelecimentoId,
          instituicaoId: usuario.instituicaoId,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = user.role;
        token.estabelecimentoId = user.estabelecimentoId;
        token.instituicaoId = user.instituicaoId;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub as string;
        session.user.role = token.role as string;
        session.user.estabelecimentoId = token.estabelecimentoId as
          string | null;
        session.user.instituicaoId = token.instituicaoId as string | null;
      }
      return session;
    },
  },
  events: {
    async signIn({ user }) {
      if (user?.id) {
        await registrarLog(user.id, "LOGIN", { email: user.email });
      }
    },
  },
});
