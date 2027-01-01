// app/api/admin/usuarios/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { atualizarUsuarioAdminSchema } from "@/lib/schemas/admin";
import { atualizarUsuario, deletarUsuario } from "@/services/admin.service";
import { EmailJaCadastradoError } from "@/services/usuario.service";
import { registrarLog } from "@/services/log.service";
import { ERROS } from "@/lib/http/responses";
import { getClientIp } from "@/lib/http/request-utils";
import { prisma } from "@/lib/db";
import { medirRota } from "@/lib/http/medir-rota";
import { registrarErro } from "@/lib/logger";

interface Contexto {
  params: Promise<{ id: string }>;
}

export const GET = medirRota(
  "/api/admin/usuarios/:id",
  "GET",
  async (_request: NextRequest, contexto) => {
    const session = await auth();
    if (session?.user?.role !== "ADMIN") return ERROS.acessoNegado();

    const { id } = await (contexto as Contexto).params;

    try {
      const usuario = await prisma.usuario.findUnique({
        where: { id },
        include: { estabelecimento: true, instituicao: true },
        omit: { senhaHash: true },
      });
      if (!usuario) return ERROS.naoEncontrado("Usuário");

      return NextResponse.json({ usuario });
    } catch (erro) {
      await registrarErro("admin/usuarios/:id][GET", erro, {
        rota: "/api/admin/usuarios/:id",
        metodo: "GET",
      });
      return ERROS.interno("buscar usuário");
    }
  },
);

export const PATCH = medirRota(
  "/api/admin/usuarios/:id",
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

    const resultado = atualizarUsuarioAdminSchema.safeParse(body);
    if (!resultado.success) {
      return ERROS.dadosInvalidos(resultado.error.flatten());
    }

    try {
      const { senha, ...alteracoes } = resultado.data;
      const usuario = await atualizarUsuario(id, resultado.data);
      const ip = getClientIp(request);
      const userAgent = request.headers.get("user-agent") || undefined;
      await registrarLog(
        session.user.id,
        "ATUALIZAR_USUARIO_ADMIN",
        // A senha nunca vai para o log, só o fato de ter mudado.
        { usuarioId: id, alteracoes: { ...alteracoes, senhaAlterada: Boolean(senha) } },
        ip,
        userAgent,
      );
      return NextResponse.json({ usuario });
    } catch (erro) {
      if (erro instanceof EmailJaCadastradoError) return ERROS.conflito(erro.message);
      await registrarErro("admin/usuarios/:id][PATCH", erro, {
        rota: "/api/admin/usuarios/:id",
        metodo: "PATCH",
        usuarioId: session.user.id,
      });
      return ERROS.interno("atualizar usuário");
    }
  },
);

export const DELETE = medirRota(
  "/api/admin/usuarios/:id",
  "DELETE",
  async (request: NextRequest, contexto) => {
    const session = await auth();
    if (session?.user?.role !== "ADMIN") return ERROS.acessoNegado();

    const { id } = await (contexto as Contexto).params;

    if (id === session.user.id) {
      return ERROS.conflito("Não é possível deletar o próprio usuário.");
    }

    try {
      await deletarUsuario(id);
      const ip = getClientIp(request);
      const userAgent = request.headers.get("user-agent") || undefined;
      await registrarLog(
        session.user.id,
        "DELETAR_USUARIO_ADMIN",
        { usuarioId: id },
        ip,
        userAgent,
      );
      return NextResponse.json({ ok: true });
    } catch (erro) {
      await registrarErro("admin/usuarios/:id][DELETE", erro, {
        rota: "/api/admin/usuarios/:id",
        metodo: "DELETE",
        usuarioId: session.user.id,
      });
      return ERROS.interno("deletar usuário");
    }
  },
);
