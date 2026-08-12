// lib/http/cron-auth.ts

import { timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import { ERROS } from "./responses";

/**
 * Valida o header Authorization de uma rota de cron/manutenção contra
 * CRON_SECRET, usando comparação em tempo constante (evita timing attack
 * na comparação do segredo). Centralizado aqui para que toda rota de cron
 * use exatamente a mesma checagem — uma rota nova não pode "esquecer" um
 * detalhe da validação porque não a reimplementa, só chama este helper.
 *
 * Uso:
 *   const negado = validarSegredoCron(request, "api/match/expirar");
 *   if (negado) return negado;
 */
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

  // timingSafeEqual exige buffers do mesmo tamanho; tamanhos diferentes já
  // significam "não bate", sem precisar (e sem poder) comparar byte a byte.
  const bateTamanho = bufAuth.length === bufEsperado.length;
  const bate = bateTamanho && timingSafeEqual(bufAuth, bufEsperado);

  if (!bate) return ERROS.naoAutorizado();
  return null;
}
