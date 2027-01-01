import type { Session, User } from "next-auth";
import type { ConfigCredenciais } from "./credenciais";
import { gravarSessao, lerSessao } from "./sessao-guardada";

type Token = Record<string, unknown>;
type RequisicaoComSessao = Request & { nextUrl: URL; auth: Session | null };

interface Config {
  session?: unknown;
  pages?: unknown;
  providers: ConfigCredenciais[];
  callbacks: {
    jwt(p: { token: Token; user?: User }): Promise<Token>;
    session(p: { session: Session; token: Token }): Promise<Session>;
  };
  events: { signIn(p: { user: User }): Promise<void> };
}

export class CredentialsSignin extends Error {
  code = "credentials";
}

/** Executa a configuração real de src/auth.ts; só o cookie de sessão vira um item no navegador. */
export default function NextAuth(config: Config) {
  function auth(): Promise<Session | null>;
  function auth<T>(fn: (req: RequisicaoComSessao) => T): (req: Request) => Promise<T>;
  function auth<T>(fn?: (req: RequisicaoComSessao) => T) {
    if (!fn) return Promise.resolve(lerSessao());
    return async (req: Request) => fn(Object.assign(req, { auth: lerSessao() }) as RequisicaoComSessao);
  }

  async function signIn(credenciais: Record<string, unknown>): Promise<Session | null> {
    const usuario = await config.providers[0].authorize(credenciais, new Request(location.href));
    if (!usuario) return null;
    const token = await config.callbacks.jwt({ token: { sub: usuario.id }, user: usuario });
    const sessao = await config.callbacks.session({
      session: {
        user: { name: usuario.name, email: usuario.email },
        expires: new Date(Date.now() + 30 * 86_400_000).toISOString(),
      } as Session,
      token,
    });
    await config.events.signIn({ user: usuario });
    gravarSessao(sessao);
    return sessao;
  }

  return { handlers: {}, auth, signIn, signOut: async () => gravarSessao(null) };
}
