// app/api/admin/usuarios/route.ts
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import {
  criarUsuarioAdminSchema,
  filtrosUsuariosSchema,
} from "@/lib/schemas/admin";
import { listarUsuarios, criarUsuario } from "@/services/admin.service";
import { EmailJaCadastradoError } from "@/services/usuario.service";
import { registrarLog } from "@/services/log.service";
import { ERROS } from "@/lib/http/responses";
import { getClientIp } from "@/lib/http/request-utils";
import { medirRota } from "@/lib/http/medir-rota";
import { registrarErro } from "@/lib/logger";

export const GET = medirRota("/api/admin/usuarios", "GET", async (request: NextRequest) => {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") return ERROS.acessoNegado();

  const searchParams = Object.fromEntries(request.nextUrl.searchParams);
  const filtros = filtrosUsuariosSchema.safeParse(searchParams);
  if (!filtros.success) {
    return ERROS.dadosInvalidos(filtros.error.flatten());
  }

  try {
    const resultado = await listarUsuarios(filtros.data);
    return NextResponse.json(resultado);
  } catch (erro) {
    await registrarErro("admin/usuarios][GET", erro);
    return ERROS.interno("listar usuários");
  }
});

export const POST = medirRota("/api/admin/usuarios", "POST", async (request: NextRequest) => {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") return ERROS.acessoNegado();

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return ERROS.dadosInvalidos("Corpo da requisição precisa ser JSON válido");
  }

  const resultado = criarUsuarioAdminSchema.safeParse(body);
  if (!resultado.success) {
    return ERROS.dadosInvalidos(resultado.error.flatten());
  }

  try {
    const usuario = await criarUsuario(resultado.data);
    const ip = getClientIp(request);
    const userAgent = request.headers.get("user-agent") || undefined;
    await registrarLog(
      session.user.id,
      "CRIAR_USUARIO_ADMIN",
      { usuarioId: usuario.id, email: usuario.email },
      ip,
      userAgent,
    );
    return NextResponse.json({ usuario }, { status: 201 });
  } catch (erro) {
    if (erro instanceof EmailJaCadastradoError) return ERROS.conflito(erro.message);
    await registrarErro("admin/usuarios][POST", erro, { usuarioId: session.user.id });
    return ERROS.interno("criar usuário");
  }
});
