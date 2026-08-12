// lib/schemas/estabelecimento.ts

import { z } from "zod";

export const estabelecimentoSchema = z.object({
  nome: z.string().min(1, "Nome do estabelecimento é obrigatório"),
  tipo: z.enum(["FEIRA", "MERCADO", "PRODUTOR"], {
    message: "Tipo deve ser FEIRA, MERCADO ou PRODUTOR",
  }),
  latitude: z.number().min(-90).max(90, "Latitude inválida"),
  longitude: z.number().min(-180).max(180, "Longitude inválida"),
});

export const atualizarEstabelecimentoSchema = z.object({
  nome: z.string().min(1, "Nome não pode estar vazio").optional(),
  tipo: z.enum(["FEIRA", "MERCADO", "PRODUTOR"]).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
});

export type EstabelecimentoInput = z.infer<typeof estabelecimentoSchema>;
export type AtualizarEstabelecimentoInput = z.infer<
  typeof atualizarEstabelecimentoSchema
>;
