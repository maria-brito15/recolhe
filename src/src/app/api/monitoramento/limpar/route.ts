// app/api/monitoramento/limpar/route.ts

import { NextRequest, NextResponse } from "next/server";
import { limparDadosMonitoramento } from "@/services/monitoramento.service";
import { registrarLog } from "@/services/log.service";
import { ERROS } from "@/lib/http/responses";
import { medirRota } from "@/lib/http/medir-rota";
import { registrarErro } from "@/lib/logger";
import { validarSegredoCron } from "@/lib/http/cron-auth";

async function executar(request: NextRequest) {
  const negado = validarSegredoCron(request, "api/monitoramento/limpar");
  if (negado) return negado;

  try {
    const resultado = await limparDadosMonitoramento();
    await registrarLog(null, "LIMPAR_MONITORAMENTO_CRON", resultado);
    return NextResponse.json(resultado);
  } catch (erro) {
    await registrarErro("api/monitoramento/limpar", erro);
    return ERROS.interno("processar limpeza de monitoramento");
  }
}

export const GET = medirRota("/api/monitoramento/limpar", "GET", executar);
export const POST = medirRota("/api/monitoramento/limpar", "POST", executar);
