// lib/schemas/usuario.ts

import { z } from "zod";
import { emailSchema } from "./email";
import { estabelecimentoSchema } from "./estabelecimento";
import { instituicaoSchema } from "./instituicao";

const camposBase = {
  nome: z.string().min(1, "Nome é obrigatório"),
  email: emailSchema,
  senha: z.string().min(8, "Senha deve ter no mínimo 8 caracteres"),
};

export const registrarUsuarioSchema = z.discriminatedUnion("role", [
  z.object({
    role: z.literal("ESTABELECIMENTO"),
    ...camposBase,
    estabelecimento: estabelecimentoSchema,
  }),
  z.object({
    role: z.literal("INSTITUICAO"),
    ...camposBase,
    instituicao: instituicaoSchema,
  }),
]);

export type RegistrarUsuarioInput = z.infer<typeof registrarUsuarioSchema>;
