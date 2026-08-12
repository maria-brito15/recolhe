// proxy.ts

import { auth } from "@/auth";
import { NextResponse } from "next/server";

const ROTAS_PUBLICAS = [
  "/api/auth",
  "/api/docs",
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
