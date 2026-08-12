// app/api/admin/dashboard/route.ts

import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { obterMetricasGlobais } from "@/services/admin.service";
import { listarLogs } from "@/services/log.service";
import { ERROS } from "@/lib/http/responses";
import { medirRota } from "@/lib/http/medir-rota";
import { registrarErro } from "@/lib/logger";

const LOGS_RECENTES_TAMANHO = 10;

export const GET = medirRota("/api/admin/dashboard", "GET", async () => {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") return ERROS.acessoNegado();

  try {
    const [metricas, logsRecentes] = await Promise.all([
      obterMetricasGlobais(),
      listarLogs({ page: 1, size: LOGS_RECENTES_TAMANHO }),
    ]);

    return NextResponse.json({
      metricas,
      logsRecentes: logsRecentes.logs,
    });
  } catch (erro) {
    await registrarErro("admin/dashboard][GET", erro);
    return ERROS.interno("montar dashboard administrativo");
  }
});
