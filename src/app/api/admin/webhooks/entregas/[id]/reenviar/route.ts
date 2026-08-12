// app/api/admin/webhooks/entregas/[id]/reenviar/route.ts
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import {
  reenviarEntregaWebhook,
  WebhookNaoEncontradoError,
} from "@/services/webhook.service";
import { registrarLog } from "@/services/log.service";
import { ERROS } from "@/lib/http/responses";
import { getClientIp } from "@/lib/http/request-utils";
import { medirRota } from "@/lib/http/medir-rota";
import { registrarErro } from "@/lib/logger";

interface Contexto {
  params: Promise<{ id: string }>;
}

export const POST = medirRota(
  "/api/admin/webhooks/entregas/:id/reenviar",
  "POST",
  async (request: NextRequest, contexto) => {
    const session = await auth();
    if (session?.user?.role !== "ADMIN") return ERROS.acessoNegado();

    const { id } = await (contexto as Contexto).params;

    try {
      const entrega = await reenviarEntregaWebhook(id);

      const ip = getClientIp(request);
      const userAgent = request.headers.get("user-agent") || undefined;
      await registrarLog(
        session.user.id,
        "REENVIAR_ENTREGA_WEBHOOK",
        { entregaId: id, status: entrega.status },
        ip,
        userAgent,
      );

      return NextResponse.json({ entrega });
    } catch (erro) {
      if (erro instanceof WebhookNaoEncontradoError) {
        return ERROS.naoEncontrado("Entrega de webhook");
      }
      await registrarErro("admin/webhooks/entregas/:id/reenviar][POST", erro, {
        rota: "/api/admin/webhooks/entregas/:id/reenviar",
        metodo: "POST",
        usuarioId: session.user.id,
      });
      return ERROS.interno("reenviar entrega do webhook");
    }
  },
);
