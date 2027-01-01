// lib/schemas/admin.ts

import { z } from "zod";
import { emailSchema } from "./email";
import { estabelecimentoSchema } from "./estabelecimento";
import { instituicaoSchema } from "./instituicao";

export const criarUsuarioAdminSchema = z
  .object({
    nome: z.string().min(1, "Nome é obrigatório"),
    email: emailSchema,
    senha: z.string().min(8, "Senha deve ter no mínimo 8 caracteres"),
    role: z.enum(["ADMIN", "ESTABELECIMENTO", "INSTITUICAO"]),
    estabelecimento: estabelecimentoSchema.optional(),
    instituicao: instituicaoSchema.optional(),
  })
  .refine(
    (data) => {
      if (data.role === "ESTABELECIMENTO" && !data.estabelecimento) {
        return false;
      }
      if (data.role === "INSTITUICAO" && !data.instituicao) {
        return false;
      }
      return true;
    },
    {
      message:
        "Para role ESTABELECIMENTO ou INSTITUICAO, os dados da entidade são obrigatórios.",
      path: ["estabelecimento"],
    },
  );

export const atualizarUsuarioAdminSchema = z.object({
  nome: z.string().min(1).optional(),
  email: emailSchema.optional(),
  senha: z.string().min(8).optional(),
  role: z.enum(["ADMIN", "ESTABELECIMENTO", "INSTITUICAO"]).optional(),
  estabelecimentoId: z.string().cuid().optional(),
  instituicaoId: z.string().cuid().optional(),
});

export const filtrosUsuariosSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  size: z.coerce.number().int().positive().max(100).default(50),
  busca: z.string().min(1).optional(),
  role: z.enum(["ADMIN", "ESTABELECIMENTO", "INSTITUICAO"]).optional(),
});

export const filtrosLogsSchema = z.object({
  usuarioId: z.string().cuid().optional(),
  acao: z.string().optional(),
  dataDe: z.string().datetime().optional(),
  dataAte: z.string().datetime().optional(),
  page: z.coerce.number().int().positive().default(1),
  size: z.coerce.number().int().positive().max(100).default(50),
});

export type CriarUsuarioAdminInput = z.infer<typeof criarUsuarioAdminSchema>;
export type AtualizarUsuarioAdminInput = z.infer<
  typeof atualizarUsuarioAdminSchema
>;
export type FiltrosUsuariosInput = z.infer<typeof filtrosUsuariosSchema>;
export type FiltrosLogsInput = z.infer<typeof filtrosLogsSchema>;
