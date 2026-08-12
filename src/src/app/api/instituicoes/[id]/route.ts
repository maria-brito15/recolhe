// app/api/instituicoes/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { atualizarInstituicaoSchema } from "@/lib/schemas/instituicao";
import {
  buscarInstituicao,
  atualizarInstituicao,
  deletarInstituicao,
} from "@/services/instituicao.service";
import { ERROS } from "@/lib/http/responses";
import { getClientIp } from "@/lib/http/request-utils";
import { medirRota } from "@/lib/http/medir-rota";
import { registrarErro } from "@/lib/logger";

interface Contexto {
  params: Promise<{ id: string }>;
}

export const GET = medirRota(
  "/api/instituicoes/:id",
  "GET",
  async (_request: NextRequest, contexto) => {
    const { id } = await (contexto as Contexto).params;

    try {
      const instituicao = await buscarInstituicao(id);
      if (!instituicao) return ERROS.naoEncontrado("Instituição");
      return NextResponse.json({ instituicao });
    } catch (erro) {
      await registrarErro("api/instituicoes/:id][GET", erro, {
        rota: "/api/instituicoes/:id",
        metodo: "GET",
      });
      return ERROS.interno("buscar instituição");
    }
  },
);

export const PATCH = medirRota(
  "/api/instituicoes/:id",
  "PATCH",
  async (request: NextRequest, contexto) => {
    const { id } = await (contexto as Contexto).params;
    const session = await auth();
    const usuario = session?.user;

    if (!usuario) return ERROS.naoAutorizado();
    if (usuario.role !== "ADMIN" && usuario.instituicaoId !== id) {
      return ERROS.acessoNegado();
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return ERROS.dadosInvalidos("Corpo da requisição precisa ser JSON válido");
    }

    const resultado = atualizarInstituicaoSchema.safeParse(body);
    if (!resultado.success) {
      return ERROS.dadosInvalidos(resultado.error.flatten());
    }

    try {
      const ip = getClientIp(request);
      const userAgent = request.headers.get("user-agent") || undefined;
      const instituicao = await atualizarInstituicao(
        id,
        resultado.data,
        usuario.id,
        ip,
        userAgent,
      );
      return NextResponse.json({ instituicao });
    } catch (erro) {
      await registrarErro("api/instituicoes/:id][PATCH", erro, {
        rota: "/api/instituicoes/:id",
        metodo: "PATCH",
        usuarioId: usuario.id,
      });
      return ERROS.interno("atualizar instituição");
    }
  },
);

export const DELETE = medirRota(
  "/api/instituicoes/:id",
  "DELETE",
  async (request: NextRequest, contexto) => {
    const { id } = await (contexto as Contexto).params;
    const session = await auth();
    const usuario = session?.user;

    if (!usuario) return ERROS.naoAutorizado();
    if (usuario.role !== "ADMIN" && usuario.instituicaoId !== id) {
      return ERROS.acessoNegado();
    }

    try {
      const ip = getClientIp(request);
      const userAgent = request.headers.get("user-agent") || undefined;
      await deletarInstituicao(id, usuario.id, ip, userAgent);
      return NextResponse.json({ ok: true });
    } catch (erro) {
      await registrarErro("api/instituicoes/:id][DELETE", erro, {
        rota: "/api/instituicoes/:id",
        metodo: "DELETE",
        usuarioId: usuario.id,
      });
      return ERROS.interno("remover instituição");
    }
  },
);
