// lib/logger.ts

import { createHash } from "node:crypto";
import { prisma } from "@/lib/db";

export type NivelErro = "WARN" | "ERROR" | "FATAL";

export interface MetadataErro {
  rota?: string;
  metodo?: string;
  usuarioId?: string;
  [chave: string]: unknown;
}

function simplificarStack(stack?: string): string {
  if (!stack) return "";
  return stack.split("\n").slice(0, 3).join("\n");
}

function calcularHash(
  mensagem: string,
  stack: string | undefined,
  contexto: string,
): string {
  const base = `${contexto}::${mensagem}::${simplificarStack(stack)}`;
  return createHash("sha256").update(base).digest("hex");
}

export async function registrarErro(
  contexto: string,
  erro: unknown,
  metadata?: MetadataErro,
  nivel: NivelErro = "ERROR",
): Promise<void> {
  const mensagem = erro instanceof Error ? erro.message : String(erro);
  const stack = erro instanceof Error ? erro.stack : undefined;

  console.error(`[${contexto}]`, erro);

  try {
    const hash = calcularHash(mensagem, stack, contexto);
    const agora = new Date();

    await prisma.erroSistema.upsert({
      where: { hash },
      update: {
        ocorrencias: { increment: 1 },
        ultimaOcorrenciaEm: agora,
        status: "ABERTO",
      },
      create: {
        hash,
        nivel,
        contexto,
        mensagem,
        stack,
        metadata: metadata ? JSON.stringify(metadata) : null,
        primeiraOcorrenciaEm: agora,
        ultimaOcorrenciaEm: agora,
      },
    });
  } catch (erroInterno) {
    console.error(
      "[logger][registrarErro] falha ao persistir erro:",
      erroInterno,
    );
  }
}

export async function registrarAviso(
  contexto: string,
  mensagem: string,
  metadata?: MetadataErro,
): Promise<void> {
  console.warn(`[${contexto}] ${mensagem}`);
  return registrarErro(contexto, new Error(mensagem), metadata, "WARN");
}
