// lib/schemas/notificacao.ts

import { z } from "zod";
import { paginacaoSchema } from "./filtros";
import { eventoWebhookSchema } from "./webhook";

export const atualizarPreferenciaNotificacaoSchema = z.object({
  eventos: z.array(eventoWebhookSchema),
});

export const filtrarNotificacoesEmailSchema = paginacaoSchema.extend({
  status: z.enum(["SUCESSO", "FALHA", "PENDENTE"]).optional(),
  evento: eventoWebhookSchema.optional(),
  usuarioId: z.string().cuid().optional(),
});

export type AtualizarPreferenciaNotificacaoInput = z.infer<
  typeof atualizarPreferenciaNotificacaoSchema
>;
export type FiltrarNotificacoesEmailInput = z.infer<
  typeof filtrarNotificacoesEmailSchema
>;
