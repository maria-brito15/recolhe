// app/api/previsao/route.ts
import { NextRequest, NextResponse } from "next/server";
import { previsaoSchema } from "@/lib/schemas/previsao";
import { preverExcedenteComIA } from "@/lib/ai/previsao-ia";
import { ERROS } from "@/lib/http/responses";
import { medirRota } from "@/lib/http/medir-rota";
import { registrarErro } from "@/lib/logger";

export const POST = medirRota("/api/previsao", "POST", async (request: NextRequest) => {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return ERROS.dadosInvalidos("Corpo da requisição precisa ser JSON válido");
  }

  const resultado = previsaoSchema.safeParse(body);
  if (!resultado.success) {
    return ERROS.dadosInvalidos(resultado.error.flatten());
  }

  try {
    const previsao = await preverExcedenteComIA({
      ...resultado.data,
      dataReferencia: resultado.data.dataReferencia
        ? new Date(resultado.data.dataReferencia)
        : new Date(),
    });
    return NextResponse.json({ previsao });
  } catch (erro) {
    await registrarErro("api/previsao][POST", erro);
    return ERROS.interno("gerar previsão");
  }
});
