// app/api/webhooks/reentregar/route.ts
import { NextRequest, NextResponse } from "next/server";
import { processarReentregasWebhook } from "@/services/webhook.service";
import { registrarLog } from "@/services/log.service";
import { ERROS } from "@/lib/http/responses";
import { medirRota } from "@/lib/http/medir-rota";
import { registrarErro } from "@/lib/logger";
import { validarSegredoCron } from "@/lib/http/cron-auth";

async function executar(request: NextRequest) {
  const negado = validarSegredoCron(request, "api/webhooks/reentregar");
  if (negado) return negado;

  try {
    const resultados = await processarReentregasWebhook();
    
    await registrarLog(null, "REENTREGAR_WEBHOOKS_CRON", {
      processados: resultados.length,
      resultados,
    });
    return NextResponse.json({
      processados: resultados.length,
      resultados,
    });
  } catch (erro) {
    await registrarErro("api/webhooks/reentregar", erro);
    return ERROS.interno("processar reentrega de webhooks");
  }
}

export const GET = medirRota("/api/webhooks/reentregar", "GET", executar);
export const POST = medirRota("/api/webhooks/reentregar", "POST", executar);
