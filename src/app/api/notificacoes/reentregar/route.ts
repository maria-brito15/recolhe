// app/api/notificacoes/reentregar/route.ts
import { NextRequest, NextResponse } from "next/server";
import { processarReentregasEmail } from "@/services/notificacao-email.service";
import { registrarLog } from "@/services/log.service";
import { ERROS } from "@/lib/http/responses";
import { medirRota } from "@/lib/http/medir-rota";
import { registrarErro } from "@/lib/logger";
import { validarSegredoCron } from "@/lib/http/cron-auth";

async function executar(request: NextRequest) {
  const negado = validarSegredoCron(request, "api/notificacoes/reentregar");
  if (negado) return negado;

  try {
    const resultados = await processarReentregasEmail();

    await registrarLog(null, "REENTREGAR_NOTIFICACOES_EMAIL_CRON", {
      processados: resultados.length,
      resultados,
    });
    return NextResponse.json({
      processados: resultados.length,
      resultados,
    });
  } catch (erro) {
    await registrarErro("api/notificacoes/reentregar", erro);
    return ERROS.interno("processar reentrega de notificações");
  }
}

export const GET = medirRota("/api/notificacoes/reentregar", "GET", executar);
export const POST = medirRota("/api/notificacoes/reentregar", "POST", executar);
