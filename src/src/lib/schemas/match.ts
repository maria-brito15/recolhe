// lib/schemas/match.ts
import { z } from "zod";
import { paginacaoSchema, ordemSchema } from "./filtros";

export const gerarMatchSchema = z.object({
  excedenteId: z.string().min(1, "excedenteId é obrigatório"),
  raioKm: z.number().positive("raioKm deve ser maior que zero").optional(),
});

export const atualizarStatusMatchSchema = z.object({
  status: z.enum(["CONFIRMADO", "CONCLUIDO", "CANCELADO"], {
    message: "Status inválido",
  }),
});

export type GerarMatchInput = z.infer<typeof gerarMatchSchema>;
export type AtualizarStatusMatchInput = z.infer<
  typeof atualizarStatusMatchSchema
>;

const CAMPOS_ORDENACAO_MATCH = ["criadoEm", "distanciaKm", "expiraEm"] as const;

export const filtrarMatchesSchema = paginacaoSchema
  .extend({
    status: z
      .enum([
        "FILA",
        "PENDENTE",
        "CONFIRMADO",
        "CONCLUIDO",
        "CANCELADO",
        "EXPIRADO",
      ])
      .optional(),
    excedenteId: z.string().min(1).optional(),
    instituicaoId: z.string().min(1).optional(),
    tipoInstituicao: z
      .enum(["ONG", "BANCO_DE_ALIMENTOS", "COZINHA_SOLIDARIA"])
      .optional(),
    busca: z.string().min(1).optional(),
    dataDe: z
      .string()
      .datetime({ message: "Data inválida (use ISO 8601)" })
      .optional(),
    dataAte: z
      .string()
      .datetime({ message: "Data inválida (use ISO 8601)" })
      .optional(),
    ordenarPor: z.enum(CAMPOS_ORDENACAO_MATCH).default("criadoEm"),
    ordem: ordemSchema.default("desc"),
  })
  .refine(
    (d) => !d.dataDe || !d.dataAte || new Date(d.dataDe) <= new Date(d.dataAte),
    { message: "dataDe não pode ser depois de dataAte", path: ["dataDe"] },
  );

export type FiltrarMatchesInput = z.infer<typeof filtrarMatchesSchema>;
