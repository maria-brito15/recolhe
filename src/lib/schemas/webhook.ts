// lib/schemas/webhook.ts
import { z } from "zod";
import { paginacaoSchema, ordemSchema } from "./filtros";

export const EVENTOS_WEBHOOK = [
  "EXCEDENTE_CRIADO",
  "MATCH_CRIADO",
  "MATCH_CONFIRMADO",
  "MATCH_CONCLUIDO",
  "MATCH_CANCELADO",
  "MATCH_EXPIRADO",
] as const;

/** Eventos que geram e-mail. EXCEDENTE_CRIADO só existe como webhook. */
export const EVENTOS_EMAIL = EVENTOS_WEBHOOK.filter(
  (evento) => evento !== "EXCEDENTE_CRIADO",
);

export const eventoWebhookSchema = z.enum(EVENTOS_WEBHOOK);

export const criarWebhookSchema = z.object({
  nome: z.string().min(1, "Nome é obrigatório").max(120),
  url: z
    .string()
    .url("URL inválida")
    .refine((url) => url.startsWith("https://") || url.startsWith("http://"), {
      message: "A URL deve usar http:// ou https://",
    }),
  eventos: z
    .array(eventoWebhookSchema)
    .min(1, "Selecione ao menos um evento"),
  ativo: z.boolean().default(true),
});

export const atualizarWebhookSchema = z.object({
  nome: z.string().min(1).max(120).optional(),
  url: z
    .string()
    .url("URL inválida")
    .refine((url) => url.startsWith("https://") || url.startsWith("http://"), {
      message: "A URL deve usar http:// ou https://",
    })
    .optional(),
  eventos: z.array(eventoWebhookSchema).min(1).optional(),
  ativo: z.boolean().optional(),
  regenerarSegredo: z.boolean().optional(),
});

const CAMPOS_ORDENACAO_WEBHOOK = ["criadoEm", "nome"] as const;

export const filtrarWebhooksSchema = paginacaoSchema.extend({
  // z.coerce.boolean() transformaria o texto "false" em true.
  ativo: z
    .enum(["true", "false"])
    .transform((valor) => valor === "true")
    .optional(),
  evento: eventoWebhookSchema.optional(),
  busca: z.string().min(1).optional(),
  ordenarPor: z.enum(CAMPOS_ORDENACAO_WEBHOOK).default("criadoEm"),
  ordem: ordemSchema.default("desc"),
});

export const filtrarEntregasWebhookSchema = paginacaoSchema.extend({
  status: z.enum(["SUCESSO", "FALHA", "PENDENTE"]).optional(),
  evento: eventoWebhookSchema.optional(),
});

export type CriarWebhookInput = z.infer<typeof criarWebhookSchema>;
export type AtualizarWebhookInput = z.infer<typeof atualizarWebhookSchema>;
export type FiltrarWebhooksInput = z.infer<typeof filtrarWebhooksSchema>;
export type FiltrarEntregasWebhookInput = z.infer<
  typeof filtrarEntregasWebhookSchema
>;
