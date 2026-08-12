// app/api/admin/metricas-globais/route.ts
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { obterMetricasGlobais } from "@/services/admin.service";
import { ERROS } from "@/lib/http/responses";
import { medirRota } from "@/lib/http/medir-rota";
import { registrarErro } from "@/lib/logger";

export const GET = medirRota("/api/admin/metricas-globais", "GET", async () => {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") return ERROS.acessoNegado();

  try {
    const metricas = await obterMetricasGlobais();
    return NextResponse.json({ metricas });
  } catch (erro) {
    await registrarErro("admin/metricas-globais][GET", erro);
    return ERROS.interno("obter métricas globais");
  }
});
