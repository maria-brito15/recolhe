// app/api/admin/monitoramento/erros/route.ts
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { filtrarErrosSchema } from "@/lib/schemas/monitoramento";
import { listarErros } from "@/services/monitoramento.service";
import { ERROS } from "@/lib/http/responses";
import { medirRota } from "@/lib/http/medir-rota";
import { registrarErro } from "@/lib/logger";

export const GET = medirRota(
  "/api/admin/monitoramento/erros",
  "GET",
  async (request: NextRequest) => {
    const session = await auth();
    if (session?.user?.role !== "ADMIN") return ERROS.acessoNegado();

    const filtros = filtrarErrosSchema.safeParse(
      Object.fromEntries(request.nextUrl.searchParams),
    );
    if (!filtros.success) {
      return ERROS.dadosInvalidos(filtros.error.flatten());
    }

    try {
      const resultado = await listarErros(filtros.data);
      return NextResponse.json(resultado);
    } catch (erro) {
      await registrarErro("admin/monitoramento/erros][GET", erro);
      return ERROS.interno("listar erros do sistema");
    }
  },
);
