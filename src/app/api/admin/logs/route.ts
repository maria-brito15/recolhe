// app/api/admin/logs/route.ts
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { filtrosLogsSchema } from "@/lib/schemas/admin";
import { listarLogs } from "@/services/log.service";
import { ERROS } from "@/lib/http/responses";
import { medirRota } from "@/lib/http/medir-rota";
import { registrarErro } from "@/lib/logger";

export const GET = medirRota("/api/admin/logs", "GET", async (request: NextRequest) => {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") return ERROS.acessoNegado();

  const filtros = filtrosLogsSchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!filtros.success) return ERROS.dadosInvalidos(filtros.error.flatten());

  try {
    return NextResponse.json(await listarLogs(filtros.data));
  } catch (erro) {
    await registrarErro("api/admin/logs][GET", erro, { usuarioId: session.user.id });
    return ERROS.interno("listar registros de auditoria");
  }
});
