// services/metrics.service.ts
import { prisma } from "@/lib/db";
import { comCache, chaveMetrics, TTL } from "@/lib/cache";
import {
  estimarPessoasBeneficiadas,
  estimarCo2EvitadoKg,
} from "@/lib/metrics";
import type { MetricasImpacto } from "@/types/domain";

export async function calcularMetricas(): Promise<MetricasImpacto> {
  return comCache(chaveMetrics(), TTL.METRICS, async () => {
    const matchesConcluidos = await prisma.match.findMany({
      where: { status: "CONCLUIDO" },
      select: {
        aguaVirtualLitro: true,
        co2EvitadoKg: true,
        areaAgricolaM2: true,
        excedente: { select: { quantidadeKg: true } },
      },
    });

    let totalKgRecuperados = 0;
    let totalAguaVirtualLitro = 0;
    let totalAreaAgricolaM2 = 0;
    let totalCo2EvitadoKg = 0;

    for (const match of matchesConcluidos) {
      totalKgRecuperados += match.excedente?.quantidadeKg ?? 0;
      totalAguaVirtualLitro += match.aguaVirtualLitro ?? 0;
      totalAreaAgricolaM2 += match.areaAgricolaM2 ?? 0;
      totalCo2EvitadoKg +=
        match.co2EvitadoKg ?? estimarCo2EvitadoKg(match.excedente?.quantidadeKg ?? 0);
    }

    return {
      totalKgRecuperados,
      totalPessoasBeneficiadas: estimarPessoasBeneficiadas(totalKgRecuperados),
      totalCo2EvitadoKg,
      totalMatchesConcluidos: matchesConcluidos.length,
      totalAguaVirtualLitro,
      totalAreaAgricolaM2,
    };
  });
}
