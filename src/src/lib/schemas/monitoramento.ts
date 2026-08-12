// lib/schemas/monitoramento.ts
import { z } from "zod";
import { paginacaoSchema, ordemSchema } from "./filtros";

export const nivelErroSchema = z.enum(["WARN", "ERROR", "FATAL"]);
export const statusErroSistemaSchema = z.enum([
  "ABERTO",
  "RESOLVIDO",
  "IGNORADO",
]);

const CAMPOS_ORDENACAO_ERRO = [
  "ultimaOcorrenciaEm",
  "primeiraOcorrenciaEm",
  "ocorrencias",
] as const;

export const filtrarErrosSchema = paginacaoSchema.extend({
  status: statusErroSistemaSchema.optional(),
  nivel: nivelErroSchema.optional(),
  contexto: z.string().min(1).optional(),
  ordenarPor: z.enum(CAMPOS_ORDENACAO_ERRO).default("ultimaOcorrenciaEm"),
  ordem: ordemSchema.default("desc"),
});

export const atualizarErroSchema = z.object({
  status: statusErroSistemaSchema,
});

export const filtrarDesempenhoSchema = z.object({
  rota: z.string().min(1).optional(),
  metodo: z.string().min(1).optional(),
  desde: z.string().datetime().optional(),
  ate: z.string().datetime().optional(),
});

export type FiltrarErrosInput = z.infer<typeof filtrarErrosSchema>;
export type AtualizarErroInput = z.infer<typeof atualizarErroSchema>;
export type FiltrarDesempenhoInput = z.infer<typeof filtrarDesempenhoSchema>;
