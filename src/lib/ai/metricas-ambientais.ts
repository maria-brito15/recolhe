// lib/ai/metricas-ambientais.ts

import { gerarJSON } from "./gemini";

interface FatoresAmbientais {
  aguaVirtualLitroPorKg: number;
  co2KgPorKg: number;
  areaAgricolaM2PorKg: number;
}

const BASE_LOCAL: Record<string, FatoresAmbientais> = {
  "carne bovina": {
    aguaVirtualLitroPorKg: 15000,
    co2KgPorKg: 27,
    areaAgricolaM2PorKg: 1.2,
  },
  "frango": {
    aguaVirtualLitroPorKg: 4300,
    co2KgPorKg: 6.9,
    areaAgricolaM2PorKg: 0.4,
  },
  "arroz": {
    aguaVirtualLitroPorKg: 2500,
    co2KgPorKg: 2.5,
    areaAgricolaM2PorKg: 0.3,
  },
  "tomate": {
    aguaVirtualLitroPorKg: 180,
    co2KgPorKg: 0.5,
    areaAgricolaM2PorKg: 0.1,
  },
  
};

function buscarFatoresLocais(tipoAlimento: string): FatoresAmbientais | null {
  const chave = tipoAlimento.toLowerCase().trim();
  return BASE_LOCAL[chave] ?? null;
}

export async function estimarFatoresAmbientais(
  tipoAlimento: string,
): Promise<FatoresAmbientais> {
  const local = buscarFatoresLocais(tipoAlimento);
  if (local) return local;

  const prompt = `
    Para o alimento "${tipoAlimento}", forneça em JSON:
    - aguaVirtualLitroPorKg (litros de água por kg)
    - co2KgPorKg (kg de CO2 equivalente por kg)
    - areaAgricolaM2PorKg (metros quadrados de área agrícola por kg)
    Use médias globais confiáveis.
  `;
  try {
    const resultado = await gerarJSON<FatoresAmbientais>(prompt, {
      systemInstruction:
        "Você é um especialista em pegada ambiental de alimentos.",
      temperature: 0.2,
    });
    return resultado;
  } catch {
    return {
      aguaVirtualLitroPorKg: 1000,
      co2KgPorKg: 1,
      areaAgricolaM2PorKg: 0.2,
    };
  }
}
