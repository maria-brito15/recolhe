// app/api/admin/monitoramento/erros/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { atualizarErroSchema } from "@/lib/schemas/monitoramento";
import {
  buscarErro,
  atualizarStatusErro,
  ErroSistemaNaoEncontradoError,
} from "@/services/monitoramento.service";
import { ERROS } from "@/lib/http/responses";
import { getClientIp } from "@/lib/http/request-utils";
import { medirRota } from "@/lib/http/medir-rota";
import { registrarErro } from "@/lib/logger";

interface Contexto {
  params: Promise<{ id: string }>;
}

export const GET = medirRota(
  "/api/admin/monitoramento/erros/:id",
  "GET",
  async (request: NextRequest, contexto) => {
    const session = await auth();
    if (session?.user?.role !== "ADMIN") return ERROS.acessoNegado();

    const { id } = await (contexto as Contexto).params;

    try {
      const erro = await buscarErro(id);
      if (!erro) return ERROS.naoEncontrado("Erro");
      return NextResponse.json({ erro });
    } catch (erroInterno) {
      await registrarErro("admin/monitoramento/erros/:id][GET", erroInterno, {
        rota: "/api/admin/monitoramento/erros/:id",
        metodo: "GET",
      });
      return ERROS.interno("buscar erro do sistema");
    }
  },
);

export const PATCH = medirRota(
  "/api/admin/monitoramento/erros/:id",
  "PATCH",
  async (request: NextRequest, contexto) => {
    const session = await auth();
    if (session?.user?.role !== "ADMIN") return ERROS.acessoNegado();

    const { id } = await (contexto as Contexto).params;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return ERROS.dadosInvalidos("Corpo da requisição precisa ser JSON válido");
    }

    const resultado = atualizarErroSchema.safeParse(body);
    if (!resultado.success) {
      return ERROS.dadosInvalidos(resultado.error.flatten());
    }

    try {
      const ip = getClientIp(request);
      const userAgent = request.headers.get("user-agent") || undefined;
      const erro = await atualizarStatusErro(
        id,
        resultado.data,
        session.user.id,
        ip,
        userAgent,
      );
      return NextResponse.json({ erro });
    } catch (erroInterno) {
      if (erroInterno instanceof ErroSistemaNaoEncontradoError) {
        return ERROS.naoEncontrado("Erro");
      }
      await registrarErro("admin/monitoramento/erros/:id][PATCH", erroInterno, {
        rota: "/api/admin/monitoramento/erros/:id",
        metodo: "PATCH",
      });
      return ERROS.interno("atualizar status do erro");
    }
  },
);
