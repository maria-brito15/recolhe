// lib/schemas/instituicao.ts

import { z } from "zod";
import { paginacaoSchema, ordemSchema } from "./filtros";

export const instituicaoSchema = z.object({
  nome: z.string().min(1, "Nome da instituição é obrigatório"),
  tipo: z.enum(["ONG", "BANCO_DE_ALIMENTOS", "COZINHA_SOLIDARIA"], {
    message: "Tipo deve ser ONG, BANCO_DE_ALIMENTOS ou COZINHA_SOLIDARIA",
  }),
  latitude: z.number().min(-90).max(90, "Latitude inválida"),
  longitude: z.number().min(-180).max(180, "Longitude inválida"),
  capacidadeKg: z
    .number()
    .positive("Capacidade deve ser maior que zero")
    .optional(),
});

export const atualizarInstituicaoSchema = z.object({
  nome: z.string().min(1, "Nome não pode estar vazio").optional(),
  tipo: z.enum(["ONG", "BANCO_DE_ALIMENTOS", "COZINHA_SOLIDARIA"]).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  capacidadeKg: z.number().positive().nullable().optional(),
});

export type InstituicaoInput = z.infer<typeof instituicaoSchema>;
export type AtualizarInstituicaoInput = z.infer<
  typeof atualizarInstituicaoSchema
>;

const CAMPOS_ORDENACAO_INSTITUICAO = [
  "nome",
  "capacidadeKg",
  "criadoEm",
  "distancia",
] as const;

export const filtrarInstituicoesSchema = paginacaoSchema
  .extend({
    size: z.coerce.number().int().positive().max(200).default(50),
    tipo: z.enum(["ONG", "BANCO_DE_ALIMENTOS", "COZINHA_SOLIDARIA"]).optional(),
    busca: z.string().min(1).optional(),
    capacidadeMin: z.coerce.number().nonnegative().optional(),
    capacidadeMax: z.coerce.number().positive().optional(),
    latitude: z.coerce.number().min(-90).max(90).optional(),
    longitude: z.coerce.number().min(-180).max(180).optional(),
    raioKm: z.coerce.number().positive().optional(),
    ordenarPor: z.enum(CAMPOS_ORDENACAO_INSTITUICAO).default("criadoEm"),
    ordem: ordemSchema.default("desc"),
  })
  .refine(
    (d) =>
      d.capacidadeMin == null ||
      d.capacidadeMax == null ||
      d.capacidadeMin <= d.capacidadeMax,
    {
      message: "capacidadeMin não pode ser maior que capacidadeMax",
      path: ["capacidadeMin"],
    },
  )
  .refine((d) => (d.latitude == null) === (d.longitude == null), {
    message: "Informe latitude e longitude juntas para busca por proximidade",
    path: ["latitude"],
  })
  .refine(
    (d) =>
      d.ordenarPor !== "distancia" ||
      (d.latitude != null && d.longitude != null),
    {
      message: "Ordenar por distância exige latitude e longitude",
      path: ["ordenarPor"],
    },
  );

export type FiltrarInstituicoesInput = z.infer<
  typeof filtrarInstituicoesSchema
>;
