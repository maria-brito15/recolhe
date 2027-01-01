// lib/schemas/email.ts

import { z } from "zod";

/** E-mail sem espaços e em minúsculas: "Ana@X.com" e "ana@x.com" são a mesma conta. */
export const emailSchema = z.string().trim().toLowerCase().email("Email inválido");
