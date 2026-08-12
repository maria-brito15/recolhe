// app/api/admin/notificacoes-email/route.ts
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { filtrarNotificacoesEmailSchema } from "@/lib/schemas/notificacao";
import { listarNotificacoesEmail } from "@/services/notificacao-email.service";
import { ERROS } from "@/lib/http/responses";
import { medirRota } from "@/lib/http/medir-rota";
import { registrarErro } from "@/lib/logger";

export const GET = medirRota(
  "/api/admin/notificacoes-email",
  "GET",
  async (request: NextRequest) => {
    const session = await auth();
    if (session?.user?.role !== "ADMIN") return ERROS.acessoNegado();

    const searchParams = Object.fromEntries(request.nextUrl.searchParams);
    const filtros = filtrarNotificacoesEmailSchema.safeParse(searchParams);
    if (!filtros.success) {
      return ERROS.dadosInvalidos(filtros.error.flatten());
    }

    try {
      const resultado = await listarNotificacoesEmail(filtros.data);
      return NextResponse.json(resultado);
    } catch (erro) {
      await registrarErro("admin/notificacoes-email][GET", erro);
      return ERROS.interno("listar notificações de e-mail");
    }
  },
);
