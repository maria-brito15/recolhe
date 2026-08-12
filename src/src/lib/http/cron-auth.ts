// lib/http/cron-auth.ts

import { timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import { ERROS } from "./responses";

export function validarSegredoCron(
  request: NextRequest,
  contexto: string,
): ReturnType<typeof ERROS.interno> | ReturnType<typeof ERROS.naoAutorizado> | null {
  const segredoEsperado = process.env.CRON_SECRET;
  if (!segredoEsperado) {
    console.error(`[${contexto}] CRON_SECRET não configurado`);
    return ERROS.interno("validar autorização da rotina");
  }

  const auth = request.headers.get("authorization") ?? "";
  const esperado = `Bearer ${segredoEsperado}`;

  const bufAuth = Buffer.from(auth);
  const bufEsperado = Buffer.from(esperado);

  const bateTamanho = bufAuth.length === bufEsperado.length;
  const bate = bateTamanho && timingSafeEqual(bufAuth, bufEsperado);

  if (!bate) return ERROS.naoAutorizado();
  return null;
}
