// app/api/admin/webhooks/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { atualizarWebhookSchema } from "@/lib/schemas/webhook";
import {
  buscarWebhook,
  atualizarWebhook,
  deletarWebhook,
  WebhookNaoEncontradoError,
  UrlWebhookBloqueadaError,
} from "@/services/webhook.service";
import { ERROS } from "@/lib/http/responses";
import { getClientIp } from "@/lib/http/request-utils";
import { medirRota } from "@/lib/http/medir-rota";
import { registrarErro } from "@/lib/logger";

interface Contexto {
  params: Promise<{ id: string }>;
}

export const GET = medirRota(
  "/api/admin/webhooks/:id",
  "GET",
  async (_request: NextRequest, contexto) => {
    const session = await auth();
    if (session?.user?.role !== "ADMIN") return ERROS.acessoNegado();

    const { id } = await (contexto as Contexto).params;

    try {
      const webhook = await buscarWebhook(id);
      if (!webhook) return ERROS.naoEncontrado("Webhook");
      return NextResponse.json({ webhook });
    } catch (erro) {
      await registrarErro("admin/webhooks/:id][GET", erro, {
        rota: "/api/admin/webhooks/:id",
        metodo: "GET",
      });
      return ERROS.interno("buscar webhook");
    }
  },
);

export const PATCH = medirRota(
  "/api/admin/webhooks/:id",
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

    const resultado = atualizarWebhookSchema.safeParse(body);
    if (!resultado.success) {
      return ERROS.dadosInvalidos(resultado.error.flatten());
    }

    try {
      const ip = getClientIp(request);
      const userAgent = request.headers.get("user-agent") || undefined;
      const webhook = await atualizarWebhook(
        id,
        resultado.data,
        session.user.id,
        ip,
        userAgent,
      );
      return NextResponse.json({ webhook });
    } catch (erro) {
      if (erro instanceof WebhookNaoEncontradoError) {
        return ERROS.naoEncontrado("Webhook");
      }
      if (erro instanceof UrlWebhookBloqueadaError) {
        return ERROS.dadosInvalidos({ url: [erro.message] });
      }
      await registrarErro("admin/webhooks/:id][PATCH", erro, {
        rota: "/api/admin/webhooks/:id",
        metodo: "PATCH",
        usuarioId: session.user.id,
      });
      return ERROS.interno("atualizar webhook");
    }
  },
);

export const DELETE = medirRota(
  "/api/admin/webhooks/:id",
  "DELETE",
  async (request: NextRequest, contexto) => {
    const session = await auth();
    if (session?.user?.role !== "ADMIN") return ERROS.acessoNegado();

    const { id } = await (contexto as Contexto).params;

    try {
      const ip = getClientIp(request);
      const userAgent = request.headers.get("user-agent") || undefined;
      await deletarWebhook(id, session.user.id, ip, userAgent);
      return new NextResponse(null, { status: 204 });
    } catch (erro) {
      if (erro instanceof WebhookNaoEncontradoError) {
        return ERROS.naoEncontrado("Webhook");
      }
      await registrarErro("admin/webhooks/:id][DELETE", erro, {
        rota: "/api/admin/webhooks/:id",
        metodo: "DELETE",
        usuarioId: session.user.id,
      });
      return ERROS.interno("remover webhook");
    }
  },
);
