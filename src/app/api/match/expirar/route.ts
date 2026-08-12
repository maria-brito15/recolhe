// app/api/match/expirar/route.ts

import { NextRequest, NextResponse } from "next/server";
import { processarExpiracoes } from "@/services/match.service";
import { registrarLog } from "@/services/log.service";
import { ERROS } from "@/lib/http/responses";
import { medirRota } from "@/lib/http/medir-rota";
import { registrarErro } from "@/lib/logger";
import { validarSegredoCron } from "@/lib/http/cron-auth";

async function executar(request: NextRequest) {
  const negado = validarSegredoCron(request, "api/match/expirar");
  if (negado) return negado;

  try {
    const resultados = await processarExpiracoes();
    
    await registrarLog(null, "EXPIRAR_MATCHES_CRON", {
      processados: resultados.length,
      resultados,
    });
    return NextResponse.json({
      processados: resultados.length,
      resultados,
    });
  } catch (erro) {
    await registrarErro("api/match/expirar", erro);
    return ERROS.interno("processar expiração de matches");
  }
}

export const GET = medirRota("/api/match/expirar", "GET", executar);
export const POST = medirRota("/api/match/expirar", "POST", executar);
