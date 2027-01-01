import type { PrismaClient } from "@/gerado/client";
import { obterPrisma } from "@/demo/banco";

export const prisma = new Proxy<PrismaClient>({} as PrismaClient, {
  get: (_, prop) => Reflect.get(obterPrisma(), prop),
});
