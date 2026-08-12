// app/api/admin/webhooks/route.ts
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { criarWebhookSchema, filtrarWebhooksSchema } from "@/lib/schemas/webhook";
import { listarWebhooks, criarWebhook, UrlWebhookBloqueadaError } from "@/services/webhook.service";
import { ERROS } from "@/lib/http/responses";
import { getClientIp } from "@/lib/http/request-utils";
import { medirRota } from "@/lib/http/medir-rota";
import { registrarErro } from "@/lib/logger";

export const GET = medirRota("/api/admin/webhooks", "GET", async (request: NextRequest) => {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") return ERROS.acessoNegado();

  const searchParams = Object.fromEntries(request.nextUrl.searchParams);
  const filtros = filtrarWebhooksSchema.safeParse(searchParams);
  if (!filtros.success) {
    return ERROS.dadosInvalidos(filtros.error.flatten());
  }

  try {
    const resultado = await listarWebhooks(filtros.data);
    return NextResponse.json(resultado);
  } catch (erro) {
    await registrarErro("admin/webhooks][GET", erro);
    return ERROS.interno("listar webhooks");
  }
});

export const POST = medirRota("/api/admin/webhooks", "POST", async (request: NextRequest) => {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") return ERROS.acessoNegado();

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return ERROS.dadosInvalidos("Corpo da requisição precisa ser JSON válido");
  }

  const resultado = criarWebhookSchema.safeParse(body);
  if (!resultado.success) {
    return ERROS.dadosInvalidos(resultado.error.flatten());
  }

  try {
    const ip = getClientIp(request);
    const userAgent = request.headers.get("user-agent") || undefined;
    const webhook = await criarWebhook(
      resultado.data,
      session.user.id,
      ip,
      userAgent,
    );
    
    return NextResponse.json({ webhook }, { status: 201 });
  } catch (erro) {
    if (erro instanceof UrlWebhookBloqueadaError) {
      return ERROS.dadosInvalidos({ url: [erro.message] });
    }
    await registrarErro("admin/webhooks][POST", erro, { usuarioId: session.user.id });
    return ERROS.interno("criar webhook");
  }
});
