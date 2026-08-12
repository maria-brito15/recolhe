// app/api/estabelecimentos/route.ts
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { estabelecimentoSchema } from "@/lib/schemas/estabelecimento";
import {
  listarEstabelecimentos,
  criarEstabelecimento,
} from "@/services/estabelecimento.service";
import { ERROS } from "@/lib/http/responses";
import { getClientIp } from "@/lib/http/request-utils";
import { medirRota } from "@/lib/http/medir-rota";
import { registrarErro } from "@/lib/logger";

export const GET = medirRota("/api/estabelecimentos", "GET", async () => {
  try {
    const estabelecimentos = await listarEstabelecimentos();
    return NextResponse.json({ estabelecimentos });
  } catch (erro) {
    await registrarErro("api/estabelecimentos][GET", erro);
    return ERROS.interno("listar estabelecimentos");
  }
});

export const POST = medirRota("/api/estabelecimentos", "POST", async (request: NextRequest) => {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return ERROS.acessoNegado();
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return ERROS.dadosInvalidos("Corpo da requisição precisa ser JSON válido");
  }

  const resultado = estabelecimentoSchema.safeParse(body);
  if (!resultado.success) {
    return ERROS.dadosInvalidos(resultado.error.flatten());
  }

  try {
    const ip = getClientIp(request);
    const userAgent = request.headers.get("user-agent") || undefined;
    const estabelecimento = await criarEstabelecimento(
      resultado.data,
      session.user.id,
      ip,
      userAgent,
    );
    return NextResponse.json({ estabelecimento }, { status: 201 });
  } catch (erro) {
    await registrarErro("api/estabelecimentos][POST", erro, { usuarioId: session.user.id });
    return ERROS.interno("criar estabelecimento");
  }
});
