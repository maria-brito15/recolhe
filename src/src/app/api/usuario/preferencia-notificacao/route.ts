// app/api/usuario/preferencia-notificacao/route.ts
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { atualizarPreferenciaNotificacaoSchema } from "@/lib/schemas/notificacao";
import {
  obterPreferenciaNotificacao,
  atualizarPreferenciaNotificacao,
} from "@/services/notificacao-email.service";
import { ERROS } from "@/lib/http/responses";
import { medirRota } from "@/lib/http/medir-rota";
import { registrarErro } from "@/lib/logger";

export const GET = medirRota("/api/usuario/preferencia-notificacao", "GET", async () => {
  const session = await auth();
  if (!session?.user?.id) return ERROS.naoAutorizado();

  try {
    const preferencia = await obterPreferenciaNotificacao(session.user.id);
    return NextResponse.json({ preferencia });
  } catch (erro) {
    await registrarErro("usuario/preferencia-notificacao][GET", erro, {
      usuarioId: session.user.id,
    });
    return ERROS.interno("obter preferência de notificação");
  }
});

export const PATCH = medirRota(
  "/api/usuario/preferencia-notificacao",
  "PATCH",
  async (request: NextRequest) => {
    const session = await auth();
    if (!session?.user?.id) return ERROS.naoAutorizado();

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return ERROS.dadosInvalidos("Corpo da requisição precisa ser JSON válido");
    }

    const resultado = atualizarPreferenciaNotificacaoSchema.safeParse(body);
    if (!resultado.success) {
      return ERROS.dadosInvalidos(resultado.error.flatten());
    }

    try {
      const preferencia = await atualizarPreferenciaNotificacao(
        session.user.id,
        resultado.data,
      );
      return NextResponse.json({ preferencia });
    } catch (erro) {
      await registrarErro("usuario/preferencia-notificacao][PATCH", erro, {
        usuarioId: session.user.id,
      });
      return ERROS.interno("atualizar preferência de notificação");
    }
  },
);
