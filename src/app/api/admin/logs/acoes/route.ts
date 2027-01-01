// app/api/admin/logs/acoes/route.ts
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { listarAcoesDistintas } from "@/services/log.service";
import { ERROS } from "@/lib/http/responses";
import { medirRota } from "@/lib/http/medir-rota";
import { registrarErro } from "@/lib/logger";

export const GET = medirRota("/api/admin/logs/acoes", "GET", async () => {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") return ERROS.acessoNegado();

  try {
    return NextResponse.json({ acoes: await listarAcoesDistintas() });
  } catch (erro) {
    await registrarErro("api/admin/logs/acoes][GET", erro, { usuarioId: session.user.id });
    return ERROS.interno("listar ações de auditoria");
  }
});
