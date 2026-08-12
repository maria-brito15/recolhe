// lib/desempenho.ts
//
// Registro agregado de latência por rota, em buckets de 1 hora. Chamado a
// partir de proxy.ts (que roda em Node.js runtime desde o Next 16, com
// acesso total ao Prisma) depois de cada resposta.
//
// Não bloqueia a resposta: proxy.ts chama isso de forma fire-and-forget.

import { prisma } from "@/lib/db";

function inicioDaHora(data: Date): Date {
  const truncada = new Date(data);
  truncada.setMinutes(0, 0, 0);
  return truncada;
}


export function normalizarRota(pathname: string): string {
  return pathname
    .split("/")
    .map((segmento) => (/^[a-z0-9]{20,}$/i.test(segmento) ? ":id" : segmento))
    .join("/");
}

export async function registrarDesempenho(
  rotaBruta: string,
  metodo: string,
  duracaoMs: number,
  statusCode: number,
): Promise<void> {
  try {
    const rota = normalizarRota(rotaBruta);
    const janelaHora = inicioDaHora(new Date());
    const houveErro = statusCode >= 500;

    await prisma.metricaRota.upsert({
      where: {
        rota_metodo_janelaHora: { rota, metodo, janelaHora },
      },
      update: {
        totalRequisicoes: { increment: 1 },
        totalErros: houveErro ? { increment: 1 } : undefined,
        somaDuracaoMs: { increment: duracaoMs },
        duracaoMaximaMs: undefined, 
      },
      create: {
        rota,
        metodo,
        janelaHora,
        totalRequisicoes: 1,
        totalErros: houveErro ? 1 : 0,
        somaDuracaoMs: duracaoMs,
        duracaoMaximaMs: duracaoMs,
      },
    });

    
    
    
    await prisma.metricaRota.updateMany({
      where: { rota, metodo, janelaHora, duracaoMaximaMs: { lt: duracaoMs } },
      data: { duracaoMaximaMs: duracaoMs },
    });
  } catch (erro) {
    console.error("[desempenho][registrarDesempenho] falha:", erro);
  }
}
