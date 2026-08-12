// lib/schemas/filtros.ts

import { z } from "zod";

export const paginacaoSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  size: z.coerce.number().int().positive().max(100).default(12),
});

export const proximidadeSchema = z
  .object({
    latitude: z.coerce
      .number()
      .min(-90, "Latitude inválida")
      .max(90, "Latitude inválida")
      .optional(),
    longitude: z.coerce
      .number()
      .min(-180, "Longitude inválida")
      .max(180, "Longitude inválida")
      .optional(),
    raioKm: z.coerce
      .number()
      .positive("raioKm deve ser maior que zero")
      .optional(),
  })
  .refine((d) => (d.latitude == null) === (d.longitude == null), {
    message: "Informe latitude e longitude juntas para busca por proximidade",
    path: ["latitude"],
  });

export const ordemSchema = z.enum(["asc", "desc"]);

export function serializarFiltros(filtros: Record<string, unknown>): string {
  const entradas = Object.entries(filtros)
    .filter(
      ([, valor]) => valor !== undefined && valor !== null && valor !== "",
    )
    .sort(([a], [b]) => a.localeCompare(b));

  return entradas
    .map(([chave, valor]) => `${chave}=${String(valor)}`)
    .join("&");
}
