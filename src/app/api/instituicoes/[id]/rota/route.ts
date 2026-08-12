// app/api/instituicoes/[id]/rota/route.ts
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { calcularRotaColeta } from "@/services/rota.service";
import { ERROS } from "@/lib/http/responses";
import { medirRota } from "@/lib/http/medir-rota";
import { registrarErro } from "@/lib/logger";

interface Contexto {
  params: Promise<{ id: string }>;
}

export const GET = medirRota(
  "/api/instituicoes/:id/rota",
  "GET",
  async (_request: NextRequest, contexto) => {
    const { id } = await (contexto as Contexto).params;

    const session = await auth();
    const usuario = session?.user;
    if (!usuario) return ERROS.naoAutorizado();

    const ehDono = usuario.instituicaoId === id;
    const ehAdmin = usuario.role === "ADMIN";
    if (!ehDono && !ehAdmin) return ERROS.acessoNegado();

    try {
      const rota = await calcularRotaColeta(id);
      return NextResponse.json({ rota });
    } catch (erro) {
      await registrarErro("api/instituicoes/:id/rota][GET", erro, {
        rota: "/api/instituicoes/:id/rota",
        metodo: "GET",
        usuarioId: usuario.id,
      });
      return ERROS.interno("calcular rota de coleta");
    }
  },
);
