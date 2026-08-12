// app/api/admin/webhooks/[id]/entregas/route.ts
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { filtrarEntregasWebhookSchema } from "@/lib/schemas/webhook";
import {
  listarEntregasWebhook,
  WebhookNaoEncontradoError,
} from "@/services/webhook.service";
import { ERROS } from "@/lib/http/responses";
import { medirRota } from "@/lib/http/medir-rota";
import { registrarErro } from "@/lib/logger";

interface Contexto {
  params: Promise<{ id: string }>;
}

export const GET = medirRota(
  "/api/admin/webhooks/:id/entregas",
  "GET",
  async (request: NextRequest, contexto) => {
    const session = await auth();
    if (session?.user?.role !== "ADMIN") return ERROS.acessoNegado();

    const { id } = await (contexto as Contexto).params;

    const searchParams = Object.fromEntries(request.nextUrl.searchParams);
    const filtros = filtrarEntregasWebhookSchema.safeParse(searchParams);
    if (!filtros.success) {
      return ERROS.dadosInvalidos(filtros.error.flatten());
    }

    try {
      const resultado = await listarEntregasWebhook(id, filtros.data);
      return NextResponse.json(resultado);
    } catch (erro) {
      if (erro instanceof WebhookNaoEncontradoError) {
        return ERROS.naoEncontrado("Webhook");
      }
      await registrarErro("admin/webhooks/:id/entregas][GET", erro, {
        rota: "/api/admin/webhooks/:id/entregas",
        metodo: "GET",
      });
      return ERROS.interno("listar entregas do webhook");
    }
  },
);
