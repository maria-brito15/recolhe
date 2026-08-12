// app/api/admin/notificacoes-email/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { buscarNotificacaoEmail } from "@/services/notificacao-email.service";
import { ERROS } from "@/lib/http/responses";
import { medirRota } from "@/lib/http/medir-rota";
import { registrarErro } from "@/lib/logger";

interface Contexto {
  params: Promise<{ id: string }>;
}

export const GET = medirRota(
  "/api/admin/notificacoes-email/:id",
  "GET",
  async (_request: NextRequest, contexto) => {
    const session = await auth();
    if (session?.user?.role !== "ADMIN") return ERROS.acessoNegado();

    const { id } = await (contexto as Contexto).params;

    try {
      const notificacao = await buscarNotificacaoEmail(id);
      if (!notificacao) return ERROS.naoEncontrado("Notificação de e-mail");
      return NextResponse.json({ notificacao });
    } catch (erro) {
      await registrarErro("admin/notificacoes-email/:id][GET", erro, {
        rota: "/api/admin/notificacoes-email/:id",
        metodo: "GET",
      });
      return ERROS.interno("buscar notificação de e-mail");
    }
  },
);
