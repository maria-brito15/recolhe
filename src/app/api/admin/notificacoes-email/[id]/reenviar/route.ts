// app/api/admin/notificacoes-email/[id]/reenviar/route.ts
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import {
  reenviarNotificacaoEmail,
  NotificacaoNaoEncontradaError,
} from "@/services/notificacao-email.service";
import { registrarLog } from "@/services/log.service";
import { ERROS } from "@/lib/http/responses";
import { getClientIp } from "@/lib/http/request-utils";
import { medirRota } from "@/lib/http/medir-rota";
import { registrarErro } from "@/lib/logger";

interface Contexto {
  params: Promise<{ id: string }>;
}

export const POST = medirRota(
  "/api/admin/notificacoes-email/:id/reenviar",
  "POST",
  async (request: NextRequest, contexto) => {
    const session = await auth();
    if (session?.user?.role !== "ADMIN") return ERROS.acessoNegado();

    const { id } = await (contexto as Contexto).params;

    try {
      const notificacao = await reenviarNotificacaoEmail(id);

      const ip = getClientIp(request);
      const userAgent = request.headers.get("user-agent") || undefined;
      await registrarLog(
        session.user.id,
        "REENVIAR_NOTIFICACAO_EMAIL",
        { notificacaoId: id, status: notificacao.status },
        ip,
        userAgent,
      );

      return NextResponse.json({ notificacao });
    } catch (erro) {
      if (erro instanceof NotificacaoNaoEncontradaError) {
        return ERROS.naoEncontrado("Notificação de e-mail");
      }
      await registrarErro(
        "admin/notificacoes-email/:id/reenviar][POST",
        erro,
        {
          rota: "/api/admin/notificacoes-email/:id/reenviar",
          metodo: "POST",
          usuarioId: session.user.id,
        },
      );
      return ERROS.interno("reenviar notificação de e-mail");
    }
  },
);
