// app/api/estabelecimentos/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { atualizarEstabelecimentoSchema } from "@/lib/schemas/estabelecimento";
import {
  buscarEstabelecimento,
  atualizarEstabelecimento,
  deletarEstabelecimento,
} from "@/services/estabelecimento.service";
import { ERROS } from "@/lib/http/responses";
import { getClientIp } from "@/lib/http/request-utils";
import { medirRota } from "@/lib/http/medir-rota";
import { registrarErro } from "@/lib/logger";

interface Contexto {
  params: Promise<{ id: string }>;
}

export const GET = medirRota(
  "/api/estabelecimentos/:id",
  "GET",
  async (_request: NextRequest, contexto) => {
    const { id } = await (contexto as Contexto).params;

    try {
      const estabelecimento = await buscarEstabelecimento(id);
      if (!estabelecimento) return ERROS.naoEncontrado("Estabelecimento");
      return NextResponse.json({ estabelecimento });
    } catch (erro) {
      await registrarErro("api/estabelecimentos/:id][GET", erro, {
        rota: "/api/estabelecimentos/:id",
        metodo: "GET",
      });
      return ERROS.interno("buscar estabelecimento");
    }
  },
);

export const PATCH = medirRota(
  "/api/estabelecimentos/:id",
  "PATCH",
  async (request: NextRequest, contexto) => {
    const { id } = await (contexto as Contexto).params;
    const session = await auth();
    const usuario = session?.user;

    if (!usuario) return ERROS.naoAutorizado();
    if (usuario.role !== "ADMIN" && usuario.estabelecimentoId !== id) {
      return ERROS.acessoNegado();
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return ERROS.dadosInvalidos("Corpo da requisição precisa ser JSON válido");
    }

    const resultado = atualizarEstabelecimentoSchema.safeParse(body);
    if (!resultado.success) {
      return ERROS.dadosInvalidos(resultado.error.flatten());
    }

    try {
      const ip = getClientIp(request);
      const userAgent = request.headers.get("user-agent") || undefined;
      const estabelecimento = await atualizarEstabelecimento(
        id,
        resultado.data,
        usuario.id,
        ip,
        userAgent,
      );
      return NextResponse.json({ estabelecimento });
    } catch (erro) {
      await registrarErro("api/estabelecimentos/:id][PATCH", erro, {
        rota: "/api/estabelecimentos/:id",
        metodo: "PATCH",
        usuarioId: usuario.id,
      });
      return ERROS.interno("atualizar estabelecimento");
    }
  },
);

export const DELETE = medirRota(
  "/api/estabelecimentos/:id",
  "DELETE",
  async (request: NextRequest, contexto) => {
    const { id } = await (contexto as Contexto).params;
    const session = await auth();
    const usuario = session?.user;

    if (!usuario) return ERROS.naoAutorizado();
    if (usuario.role !== "ADMIN" && usuario.estabelecimentoId !== id) {
      return ERROS.acessoNegado();
    }

    try {
      const ip = getClientIp(request);
      const userAgent = request.headers.get("user-agent") || undefined;
      await deletarEstabelecimento(id, usuario.id, ip, userAgent);
      return NextResponse.json({ ok: true });
    } catch (erro) {
      await registrarErro("api/estabelecimentos/:id][DELETE", erro, {
        rota: "/api/estabelecimentos/:id",
        metodo: "DELETE",
        usuarioId: usuario.id,
      });
      return ERROS.interno("remover estabelecimento");
    }
  },
);
