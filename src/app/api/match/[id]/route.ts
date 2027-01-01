// app/api/match/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { atualizarStatusMatchSchema } from "@/lib/schemas/match";
import {
  buscarMatch,
  atualizarStatusMatch,
  MatchNaoEncontradoError,
  MatchConflitoError,
} from "@/services/match.service";
import { ERROS } from "@/lib/http/responses";
import { getClientIp } from "@/lib/http/request-utils";
import { medirRota } from "@/lib/http/medir-rota";
import { registrarErro } from "@/lib/logger";

interface Contexto {
  params: Promise<{ id: string }>;
}

export const GET = medirRota(
  "/api/match/:id",
  "GET",
  async (_request: NextRequest, contexto) => {
    const { id } = await (contexto as Contexto).params;

    try {
      const session = await auth();
      const usuario = session?.user;
      if (!usuario) return ERROS.naoAutorizado();

      const match = await buscarMatch(id);
      if (!match) return ERROS.naoEncontrado("Match");

      const participa =
        usuario.role === "ADMIN" ||
        usuario.instituicaoId === match.instituicaoId ||
        usuario.estabelecimentoId === match.excedente.estabelecimentoId;
      if (!participa) return ERROS.acessoNegado();

      return NextResponse.json({ match });
    } catch (erro) {
      await registrarErro("api/match/:id][GET", erro, {
        rota: "/api/match/:id",
        metodo: "GET",
      });
      return ERROS.interno("buscar match");
    }
  },
);

export const PATCH = medirRota(
  "/api/match/:id",
  "PATCH",
  async (request: NextRequest, contexto) => {
    const { id } = await (contexto as Contexto).params;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return ERROS.dadosInvalidos("Corpo da requisição precisa ser JSON válido");
    }

    const resultado = atualizarStatusMatchSchema.safeParse(body);
    if (!resultado.success) {
      return ERROS.dadosInvalidos(resultado.error.flatten());
    }

    const session = await auth();
    const usuario = session?.user;

    try {
      const existente = await buscarMatch(id);
      if (!existente) return ERROS.naoEncontrado("Match");

      if (!usuario) return ERROS.naoAutorizado();

      const ehInstituicaoDona =
        usuario.instituicaoId === existente.instituicaoId;
      const ehAdmin = usuario.role === "ADMIN";
      if (!ehInstituicaoDona && !ehAdmin) return ERROS.acessoNegado();

      const ip = getClientIp(request);
      const userAgent = request.headers.get("user-agent") || undefined;
      const match = await atualizarStatusMatch(
        id,
        resultado.data.status,
        usuario.id,
        ip,
        userAgent,
      );
      return NextResponse.json({ match });
    } catch (erro) {
      if (erro instanceof MatchNaoEncontradoError) {
        return ERROS.naoEncontrado("Match");
      }
      if (erro instanceof MatchConflitoError) {
        return ERROS.conflito(erro.message);
      }
      await registrarErro("api/match/:id][PATCH", erro, {
        rota: "/api/match/:id",
        metodo: "PATCH",
        usuarioId: usuario?.id,
      });
      return ERROS.interno("atualizar status do match");
    }
  },
);
