// app/api/instituicoes/route.ts
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import {
  instituicaoSchema,
  filtrarInstituicoesSchema,
} from "@/lib/schemas/instituicao";
import {
  listarInstituicoes,
  criarInstituicao,
} from "@/services/instituicao.service";
import { ERROS } from "@/lib/http/responses";
import { getClientIp } from "@/lib/http/request-utils";
import { medirRota } from "@/lib/http/medir-rota";
import { registrarErro } from "@/lib/logger";

export const GET = medirRota("/api/instituicoes", "GET", async (request: NextRequest) => {
  const filtros = filtrarInstituicoesSchema.safeParse(
    Object.fromEntries(request.nextUrl.searchParams),
  );
  if (!filtros.success) {
    return ERROS.dadosInvalidos(filtros.error.flatten());
  }

  try {
    const resultado = await listarInstituicoes(filtros.data);
    return NextResponse.json(resultado);
  } catch (erro) {
    await registrarErro("api/instituicoes][GET", erro);
    return ERROS.interno("listar instituições");
  }
});

export const POST = medirRota("/api/instituicoes", "POST", async (request: NextRequest) => {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return ERROS.acessoNegado();
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return ERROS.dadosInvalidos("Corpo da requisição precisa ser JSON válido");
  }

  const resultado = instituicaoSchema.safeParse(body);
  if (!resultado.success) {
    return ERROS.dadosInvalidos(resultado.error.flatten());
  }

  try {
    const ip = getClientIp(request);
    const userAgent = request.headers.get("user-agent") || undefined;
    const instituicao = await criarInstituicao(
      resultado.data,
      session.user.id,
      ip,
      userAgent,
    );
    return NextResponse.json({ instituicao }, { status: 201 });
  } catch (erro) {
    await registrarErro("api/instituicoes][POST", erro, { usuarioId: session.user.id });
    return ERROS.interno("criar instituição");
  }
});
