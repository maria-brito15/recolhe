// proxy.ts
//
// Substitui middleware.ts (deprecado a partir do Next.js 16 — o framework
// não procura mais por esse nome por padrão, e o auth pararia de rodar
// silenciosamente se o arquivo antigo continuasse ali).
//
// Lógica de autenticação preservada 1:1 do middleware.ts anterior.
// Roda em Node.js runtime (obrigatório para proxy.ts no Next 16), o que
// não muda nada aqui pois esse arquivo não faz acesso a banco.

import { auth } from "@/auth";
import { NextResponse } from "next/server";

const ROTAS_PUBLICAS = [
  "/api/auth",
  "/api/docs",
  "/api/metrics",
  "/login",
  "/api/match/expirar",
  "/api/webhooks/reentregar",
  "/api/notificacoes/reentregar",
  "/api/monitoramento/limpar",
];

export default auth((req) => {
  const { pathname } = req.nextUrl;

  const ehPublica = ROTAS_PUBLICAS.some((rota) => pathname.startsWith(rota));
  if (ehPublica) return NextResponse.next();

  if (!req.auth) {
    return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/api/:path*"],
};
