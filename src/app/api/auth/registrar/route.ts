// app/api/auth/registrar/route.ts
import { NextRequest, NextResponse } from "next/server";
import { registrarUsuarioSchema } from "@/lib/schemas/usuario";
import {
  registrarUsuario,
  EmailJaCadastradoError,
} from "@/services/usuario.service";
import { ERROS } from "@/lib/http/responses";
import { getClientIp } from "@/lib/http/request-utils";
import { medirRota } from "@/lib/http/medir-rota";
import { registrarErro } from "@/lib/logger";

export const POST = medirRota("/api/auth/registrar", "POST", async (request: NextRequest) => {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return ERROS.dadosInvalidos("Corpo da requisição precisa ser JSON válido");
  }

  const resultado = registrarUsuarioSchema.safeParse(body);
  if (!resultado.success) {
    return ERROS.dadosInvalidos(resultado.error.flatten());
  }

  try {
    const ip = getClientIp(request);
    const userAgent = request.headers.get("user-agent") || undefined;
    const usuario = await registrarUsuario(resultado.data, ip, userAgent);
    return NextResponse.json({ usuario }, { status: 201 });
  } catch (erro) {
    if (erro instanceof EmailJaCadastradoError) {
      return ERROS.conflito(erro.message);
    }
    await registrarErro("api/auth/registrar", erro);
    return ERROS.interno("registrar usuário");
  }
});
