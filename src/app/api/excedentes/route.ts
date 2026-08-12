// app/api/excedentes/route.ts
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import {
  excedenteSchema,
  filtrarExcedentesSchema,
} from "@/lib/schemas/excedente";
import { listarExcedentes, criarExcedente } from "@/services/excedente.service";
import { ERROS } from "@/lib/http/responses";
import { getClientIp } from "@/lib/http/request-utils";
import { medirRota } from "@/lib/http/medir-rota";
import { registrarErro } from "@/lib/logger";

export const GET = medirRota("/api/excedentes", "GET", async (request: NextRequest) => {
  const filtros = filtrarExcedentesSchema.safeParse(
    Object.fromEntries(request.nextUrl.searchParams),
  );
  if (!filtros.success) {
    return ERROS.dadosInvalidos(filtros.error.flatten());
  }

  try {
    const resultado = await listarExcedentes(filtros.data);
    return NextResponse.json(resultado);
  } catch (erro) {
    await registrarErro("api/excedentes][GET", erro);
    return ERROS.interno("listar excedentes");
  }
});

export const POST = medirRota("/api/excedentes", "POST", async (request: NextRequest) => {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return ERROS.dadosInvalidos("Corpo da requisição precisa ser JSON válido");
  }

  const resultado = excedenteSchema.safeParse(body);
  if (!resultado.success) {
    return ERROS.dadosInvalidos(resultado.error.flatten());
  }

  const session = await auth();
  const usuario = session?.user;
  if (!usuario) return ERROS.naoAutorizado();

  const ehDono =
    usuario.estabelecimentoId === resultado.data.estabelecimentoId;
  const ehAdmin = usuario.role === "ADMIN";
  if (!ehDono && !ehAdmin) {
    return ERROS.acessoNegado();
  }

  try {
    const ip = getClientIp(request);
    const userAgent = request.headers.get("user-agent") || undefined;
    const excedente = await criarExcedente(
      resultado.data,
      usuario.id,
      ip,
      userAgent,
    );
    return NextResponse.json({ excedente }, { status: 201 });
  } catch (erro) {
    await registrarErro("api/excedentes][POST", erro, { usuarioId: usuario.id });
    return ERROS.interno("criar excedente");
  }
});
