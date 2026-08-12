// lib/schemas/excedente.ts

import { z } from "zod";
import { paginacaoSchema, ordemSchema } from "./filtros";

export const excedenteSchema = z.object({
  estabelecimentoId: z.string().min(1, "Estabelecimento é obrigatório"),
  tipoAlimento: z.string().min(1, "Tipo de alimento é obrigatório"),
  quantidadeKg: z.number().positive("Quantidade deve ser maior que zero"),
  previstoPara: z
    .string()
    .datetime({ message: "Data inválida (use ISO 8601)" }),
});

export const atualizarExcedenteSchema = z.object({
  tipoAlimento: z
    .string()
    .min(1, "Tipo de alimento não pode estar vazio")
    .optional(),
  quantidadeKg: z
    .number()
    .positive("Quantidade deve ser maior que zero")
    .optional(),
  previstoPara: z.string().datetime().optional(),
});

export type ExcedenteInput = z.infer<typeof excedenteSchema>;
export type AtualizarExcedenteInput = z.infer<typeof atualizarExcedenteSchema>;

const CAMPOS_ORDENACAO_EXCEDENTE = [
  "previstoPara",
  "quantidadeKg",
  "criadoEm",
  "distancia",
] as const;

export const filtrarExcedentesSchema = paginacaoSchema
  .extend({
    status: z
      .enum(["DISPONIVEL", "RESERVADO", "COLETADO", "EXPIRADO"])
      .optional(),
    estabelecimentoId: z.string().min(1).optional(),
    tipoEstabelecimento: z.enum(["FEIRA", "MERCADO", "PRODUTOR"]).optional(),
    tipoAlimento: z.string().min(1).optional(),
    busca: z.string().min(1).optional(),
    quantidadeMin: z.coerce.number().nonnegative().optional(),
    quantidadeMax: z.coerce.number().positive().optional(),
    previstoDe: z
      .string()
      .datetime({ message: "Data inválida (use ISO 8601)" })
      .optional(),
    previstoAte: z
      .string()
      .datetime({ message: "Data inválida (use ISO 8601)" })
      .optional(),
    latitude: z.coerce.number().min(-90).max(90).optional(),
    longitude: z.coerce.number().min(-180).max(180).optional(),
    raioKm: z.coerce.number().positive().optional(),
    ordenarPor: z.enum(CAMPOS_ORDENACAO_EXCEDENTE).default("previstoPara"),
    ordem: ordemSchema.default("asc"),
  })
  .refine(
    (d) =>
      d.quantidadeMin == null ||
      d.quantidadeMax == null ||
      d.quantidadeMin <= d.quantidadeMax,
    {
      message: "quantidadeMin não pode ser maior que quantidadeMax",
      path: ["quantidadeMin"],
    },
  )
  .refine(
    (d) =>
      !d.previstoDe ||
      !d.previstoAte ||
      new Date(d.previstoDe) <= new Date(d.previstoAte),
    {
      message: "previstoDe não pode ser depois de previstoAte",
      path: ["previstoDe"],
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

export type FiltrarExcedentesInput = z.infer<typeof filtrarExcedentesSchema>;
