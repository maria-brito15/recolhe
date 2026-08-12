// app/api/admin/monitoramento/desempenho/route.ts
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { filtrarDesempenhoSchema } from "@/lib/schemas/monitoramento";
import { obterDesempenho } from "@/services/monitoramento.service";
import { ERROS } from "@/lib/http/responses";
import { medirRota } from "@/lib/http/medir-rota";
import { registrarErro } from "@/lib/logger";

export const GET = medirRota(
  "/api/admin/monitoramento/desempenho",
  "GET",
  async (request: NextRequest) => {
    const session = await auth();
    if (session?.user?.role !== "ADMIN") return ERROS.acessoNegado();

    const filtros = filtrarDesempenhoSchema.safeParse(
      Object.fromEntries(request.nextUrl.searchParams),
    );
    if (!filtros.success) {
      return ERROS.dadosInvalidos(filtros.error.flatten());
    }

    try {
      const resultado = await obterDesempenho(filtros.data);
      return NextResponse.json(resultado);
    } catch (erro) {
      await registrarErro("admin/monitoramento/desempenho][GET", erro);
      return ERROS.interno("obter desempenho de rotas");
    }
  },
);
