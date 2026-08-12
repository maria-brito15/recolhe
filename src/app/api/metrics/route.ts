// app/api/metrics/route.ts
import { NextResponse } from "next/server";
import { calcularMetricas } from "@/services/metrics.service";
import { ERROS } from "@/lib/http/responses";
import { medirRota } from "@/lib/http/medir-rota";
import { registrarErro } from "@/lib/logger";

export const GET = medirRota("/api/metrics", "GET", async () => {
  try {
    const metrics = await calcularMetricas();
    return NextResponse.json({ metrics });
  } catch (erro) {
    await registrarErro("api/metrics][GET", erro);
    return ERROS.interno("calcular métricas");
  }
});
