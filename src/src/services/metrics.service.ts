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
    let totalCo2EvitadoRegistrado = 0;

    for (const match of matchesConcluidos) {
      totalKgRecuperados += match.excedente?.quantidadeKg ?? 0;
      totalAguaVirtualLitro += match.aguaVirtualLitro ?? 0;
      totalAreaAgricolaM2 += match.areaAgricolaM2 ?? 0;
      totalCo2EvitadoRegistrado += match.co2EvitadoKg ?? 0;
    }

    const totalCo2EvitadoKg =
      totalCo2EvitadoRegistrado > 0
        ? totalCo2EvitadoRegistrado
        : estimarCo2EvitadoKg(totalKgRecuperados);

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
