// app/api/excedentes/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { atualizarExcedenteSchema } from "@/lib/schemas/excedente";
import {
  buscarExcedente,
  atualizarExcedente,
  deletarExcedente,
  ExcedenteConflitoError,
} from "@/services/excedente.service";
import { ERROS } from "@/lib/http/responses";
import { getClientIp } from "@/lib/http/request-utils";
import { medirRota } from "@/lib/http/medir-rota";
import { registrarErro } from "@/lib/logger";

interface Contexto {
  params: Promise<{ id: string }>;
}

export const GET = medirRota(
  "/api/excedentes/:id",
  "GET",
  async (_request: NextRequest, contexto) => {
    const { id } = await (contexto as Contexto).params;

    try {
      const excedente = await buscarExcedente(id);
      if (!excedente) return ERROS.naoEncontrado("Excedente");
      return NextResponse.json({ excedente });
    } catch (erro) {
      await registrarErro("api/excedentes/:id][GET", erro, {
        rota: "/api/excedentes/:id",
        metodo: "GET",
      });
      return ERROS.interno("buscar excedente");
    }
  },
);

export const PATCH = medirRota(
  "/api/excedentes/:id",
  "PATCH",
  async (request: NextRequest, contexto) => {
    const { id } = await (contexto as Contexto).params;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return ERROS.dadosInvalidos("Corpo da requisição precisa ser JSON válido");
    }

    const resultado = atualizarExcedenteSchema.safeParse(body);
    if (!resultado.success) {
      return ERROS.dadosInvalidos(resultado.error.flatten());
    }

    const session = await auth();
    const usuario = session?.user;

    try {
      const existente = await buscarExcedente(id);
      if (!existente) return ERROS.naoEncontrado("Excedente");

      if (!usuario) return ERROS.naoAutorizado();

      const ehDono = usuario.estabelecimentoId === existente.estabelecimentoId;
      const ehAdmin = usuario.role === "ADMIN";
      if (!ehDono && !ehAdmin) return ERROS.acessoNegado();

      const ip = getClientIp(request);
      const userAgent = request.headers.get("user-agent") || undefined;
      const excedente = await atualizarExcedente(
        id,
        resultado.data,
        usuario.id,
        ip,
        userAgent,
      );
      return NextResponse.json({ excedente });
    } catch (erro) {
      if (erro instanceof ExcedenteConflitoError) {
        return ERROS.conflito(erro.message);
      }
      await registrarErro("api/excedentes/:id][PATCH", erro, {
        rota: "/api/excedentes/:id",
        metodo: "PATCH",
        usuarioId: usuario?.id,
      });
      return ERROS.interno("atualizar excedente");
    }
  },
);

export const DELETE = medirRota(
  "/api/excedentes/:id",
  "DELETE",
  async (request: NextRequest, contexto) => {
    const { id } = await (contexto as Contexto).params;
    const session = await auth();
    const usuario = session?.user;

    try {
      const existente = await buscarExcedente(id);
      if (!existente) return ERROS.naoEncontrado("Excedente");

      if (existente.status === "COLETADO") {
        return ERROS.conflito("Não é possível deletar um excedente já coletado.");
      }

      if (!usuario) return ERROS.naoAutorizado();

      const ehDono = usuario.estabelecimentoId === existente.estabelecimentoId;
      const ehAdmin = usuario.role === "ADMIN";
      if (!ehDono && !ehAdmin) return ERROS.acessoNegado();

      const ip = getClientIp(request);
      const userAgent = request.headers.get("user-agent") || undefined;
      await deletarExcedente(id, usuario.id, ip, userAgent);
      return NextResponse.json({ ok: true });
    } catch (erro) {
      await registrarErro("api/excedentes/:id][DELETE", erro, {
        rota: "/api/excedentes/:id",
        metodo: "DELETE",
        usuarioId: usuario?.id,
      });
      return ERROS.interno("remover excedente");
    }
  },
);
