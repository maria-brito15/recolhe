// lib/schemas/previsao.ts

import { z } from "zod";

export const previsaoSchema = z.object({
  nomeEstabelecimento: z.string().min(1),
  tipoEstabelecimento: z.enum(["FEIRA", "MERCADO", "PRODUTOR"]),
  tipoAlimento: z.string().min(1),
  historicoVendasKg: z
    .array(z.number().nonnegative())
    .min(1, "Histórico de vendas não pode estar vazio"),
  estoqueAtualKg: z.number().nonnegative(),
  dataReferencia: z.string().datetime().optional(),
});

export type PrevisaoInput = z.infer<typeof previsaoSchema>;
