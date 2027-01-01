// lib/email.ts
//
// Função de baixo nível para transmitir e-mails via Resend.
// Não conhece Prisma nem regras de negócio — apenas envio de e-mail,
// no mesmo espírito de lib/webhooks.ts (que só cuida de HTTP + assinatura).
import { Resend } from "resend";

const FROM = process.env.EMAIL_FROM || "ReColhe <nao-responder@recolhe.com>";

export interface ConteudoEmail {
  destinatarioEmail: string;
  assunto: string;
  html: string;
  texto: string;
}

export interface ResultadoEnvioEmail {
  sucesso: boolean;
  erro?: string;
}

export async function enviarEmail(
  conteudo: ConteudoEmail,
): Promise<ResultadoEnvioEmail> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    const mensagem = "RESEND_API_KEY não configurada. E-mail não enviado.";
    console.warn(`[email] ${mensagem}`);
    return { sucesso: false, erro: mensagem };
  }

  try {
    // A API do Resend devolve a falha em `error`, sem lançar exceção.
    const { error } = await new Resend(apiKey).emails.send({
      from: FROM,
      to: conteudo.destinatarioEmail,
      subject: conteudo.assunto,
      html: conteudo.html,
      text: conteudo.texto,
    });
    if (error) {
      console.error("[email] Envio recusado:", error.message);
      return { sucesso: false, erro: error.message };
    }
    return { sucesso: true };
  } catch (erro) {
    const mensagem =
      erro instanceof Error ? erro.message : "Erro desconhecido ao enviar e-mail";
    console.error("[email] Falha ao enviar e-mail:", erro);
    return { sucesso: false, erro: mensagem };
  }
}

export function calcularProximaTentativaEmail(
  tentativas: number,
  agora: Date = new Date(),
): Date {
  const degraus = [1, 5, 30, 120, 360]; 
  const minutos = degraus[Math.min(tentativas - 1, degraus.length - 1)];
  return new Date(agora.getTime() + minutos * 60 * 1000);
}

export const MAX_TENTATIVAS_EMAIL = 5;
