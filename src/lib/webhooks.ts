// lib/webhooks.ts
//
// Funções de baixo nível para assinar e transmitir payloads de webhook.
// Não conhece Prisma nem regras de negócio — apenas HTTP + criptografia.
import { createHmac, randomBytes, timingSafeEqual } from "crypto";

const TIMEOUT_MS = 10_000;

export function gerarSegredoWebhook(): string {
  return `whsec_${randomBytes(24).toString("hex")}`;
}

export function assinarPayload(
  corpo: string,
  segredo: string,
  timestamp: number = Math.floor(Date.now() / 1000),
): string {
  const base = `${timestamp}.${corpo}`;
  const hash = createHmac("sha256", segredo).update(base).digest("hex");
  return `t=${timestamp},v1=${hash}`;
}

export function verificarAssinatura(
  corpo: string,
  segredo: string,
  assinatura: string,
  toleranciaSegundos = 300,
): boolean {
  const partes = Object.fromEntries(
    assinatura.split(",").map((par) => par.split("=") as [string, string]),
  );
  const timestamp = Number(partes.t);
  const v1 = partes.v1;
  if (!timestamp || !v1) return false;

  const agora = Math.floor(Date.now() / 1000);
  if (Math.abs(agora - timestamp) > toleranciaSegundos) return false;

  const esperada = assinarPayload(corpo, segredo, timestamp).split("v1=")[1];
  const bufEsperado = Buffer.from(esperada);
  const bufRecebido = Buffer.from(v1);
  if (bufEsperado.length !== bufRecebido.length) return false;

  return timingSafeEqual(bufEsperado, bufRecebido);
}

export interface ResultadoEnvioWebhook {
  sucesso: boolean;
  statusHttp?: number;
  corpoResposta?: string;
  erro?: string;
}

export async function enviarWebhook(
  url: string,
  corpo: string,
  segredo: string,
  eventoId: string,
): Promise<ResultadoEnvioWebhook> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const assinatura = assinarPayload(corpo, segredo);

    const resposta = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-ReColhe-Signature": assinatura,
        "X-ReColhe-Event-Id": eventoId,
        "User-Agent": "ReColhe-Webhooks/1.0",
      },
      body: corpo,
      // Um redirecionamento poderia levar a um endereço interno, escapando do ssrf-guard.
      redirect: "manual",
      signal: controller.signal,
    });

    const corpoResposta = await resposta.text().catch(() => "");
    const corpoTruncado =
      corpoResposta.length > 2000
        ? `${corpoResposta.slice(0, 2000)}…(truncado)`
        : corpoResposta;

    return {
      sucesso: resposta.ok,
      statusHttp: resposta.status,
      corpoResposta: corpoTruncado,
      erro: resposta.ok
        ? undefined
        : `Resposta HTTP ${resposta.status} não indica sucesso`,
    };
  } catch (erro) {
    const mensagem =
      erro instanceof Error
        ? erro.name === "AbortError"
          ? `Tempo limite excedido (${TIMEOUT_MS}ms)`
          : erro.message
        : "Erro desconhecido ao enviar webhook";
    return { sucesso: false, erro: mensagem };
  } finally {
    clearTimeout(timeoutId);
  }
}

export function calcularProximaTentativa(
  tentativas: number,
  agora: Date = new Date(),
): Date {
  const degraus = [1, 5, 30, 120, 360]; 
  const minutos = degraus[Math.min(tentativas - 1, degraus.length - 1)];
  return new Date(agora.getTime() + minutos * 60 * 1000);
}

export const MAX_TENTATIVAS_WEBHOOK = 5;
