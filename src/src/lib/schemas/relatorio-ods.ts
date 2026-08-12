// lib/schemas/relatorio-ods.ts

import { z } from "zod";

export const relatorioOdsSchema = z
  .object({
    dataDe: z
      .string()
      .datetime({ message: "Data inválida (use ISO 8601)" })
      .optional(),
    dataAte: z
      .string()
      .datetime({ message: "Data inválida (use ISO 8601)" })
      .optional(),
    instituicaoId: z.string().min(1).optional(),
    estabelecimentoId: z.string().min(1).optional(),
    formato: z.enum(["json", "csv", "pdf"]).default("json"),
  })
  .refine(
    (d) => !d.dataDe || !d.dataAte || new Date(d.dataDe) <= new Date(d.dataAte),
    { message: "dataDe não pode ser depois de dataAte", path: ["dataDe"] },
  );

export type RelatorioOdsInput = z.infer<typeof relatorioOdsSchema>;
