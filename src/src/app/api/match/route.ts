// app/api/match/route.ts
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { gerarMatchSchema, filtrarMatchesSchema } from "@/lib/schemas/match";
import { gerarMatches, listarMatches, MatchConflitoError } from "@/services/match.service";
import { buscarExcedente } from "@/services/excedente.service";
import { ERROS } from "@/lib/http/responses";
import { getClientIp } from "@/lib/http/request-utils";
import { medirRota } from "@/lib/http/medir-rota";
import { registrarErro } from "@/lib/logger";

export const GET = medirRota("/api/match", "GET", async (request: NextRequest) => {
  const filtros = filtrarMatchesSchema.safeParse(
    Object.fromEntries(request.nextUrl.searchParams),
  );
  if (!filtros.success) {
    return ERROS.dadosInvalidos(filtros.error.flatten());
  }

  const session = await auth();
  const usuario = session?.user;
  if (!usuario) return ERROS.naoAutorizado();

  const escopo =
    usuario.role === "ADMIN"
      ? {}
      : usuario.role === "INSTITUICAO"
        ? { instituicaoId: usuario.instituicaoId ?? "__nenhum__" }
        : { estabelecimentoId: usuario.estabelecimentoId ?? "__nenhum__" };

  try {
    const resultado = await listarMatches(filtros.data, escopo);
    return NextResponse.json(resultado);
  } catch (erro) {
    await registrarErro("api/match][GET", erro, { usuarioId: usuario.id });
    return ERROS.interno("listar matches");
  }
});

export const POST = medirRota("/api/match", "POST", async (request: NextRequest) => {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return ERROS.dadosInvalidos("Corpo da requisição precisa ser JSON válido");
  }

  const resultado = gerarMatchSchema.safeParse(body);
  if (!resultado.success) {
    return ERROS.dadosInvalidos(resultado.error.flatten());
  }

  const session = await auth();
  const usuario = session?.user;

  try {
    const excedente = await buscarExcedente(resultado.data.excedenteId);
    if (!excedente) return ERROS.naoEncontrado("Excedente");

    if (!usuario) return ERROS.naoAutorizado();

    const ehDono = usuario.estabelecimentoId === excedente.estabelecimentoId;
    const ehAdmin = usuario.role === "ADMIN";
    if (!ehDono && !ehAdmin) return ERROS.acessoNegado();

    const ip = getClientIp(request);
    const userAgent = request.headers.get("user-agent") || undefined;
    const matches = await gerarMatches(
      resultado.data.excedenteId,
      resultado.data.raioKm,
      usuario.id,
      ip,
      userAgent,
    );
    return NextResponse.json({ matches }, { status: 201 });
  } catch (erro) {
    if (erro instanceof MatchConflitoError) {
      return ERROS.conflito(erro.message);
    }
    await registrarErro("api/match][POST", erro, { usuarioId: usuario?.id });
    return ERROS.interno("gerar matches");
  }
});
