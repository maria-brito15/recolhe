// lib/ai/metricas-ambientais.ts

import { z } from "zod";
import { gerarJSON } from "./gemini";

const fatoresSchema = z.object({
  aguaVirtualLitroPorKg: z.number().nonnegative().max(50_000),
  co2KgPorKg: z.number().nonnegative().max(200),
  areaAgricolaM2PorKg: z.number().nonnegative().max(500),
});

export type FatoresAmbientais = z.infer<typeof fatoresSchema>;

const fatores = (agua: number, co2: number, area: number): FatoresAmbientais => ({
  aguaVirtualLitroPorKg: agua,
  co2KgPorKg: co2,
  areaAgricolaM2PorKg: area,
});

/**
 * Médias por kg. Nas categorias (verdura, fruta, pão...), água de Mekonnen & Hoekstra (2011) e
 * CO2e/área de Poore & Nemecek (2018), arredondadas. São ordens de grandeza, não medições.
 */
const BASE_LOCAL: { termos: string[]; fatores: FatoresAmbientais }[] = [
  { termos: ["carne", "bife", "bovina"], fatores: fatores(15000, 27, 1.2) },
  { termos: ["frango"], fatores: fatores(4300, 6.9, 0.4) },
  { termos: ["arroz"], fatores: fatores(2500, 2.5, 0.3) },
  { termos: ["tomate"], fatores: fatores(180, 0.5, 0.1) },
  {
    termos: ["verdura", "legume", "hortalica", "folha", "alface", "couve", "pepino", "pimentao", "pimentoes", "abobrinha", "repolho"],
    fatores: fatores(320, 0.5, 0.4),
  },
  {
    termos: ["fruta", "banana", "manga", "mamao", "laranja", "maca", "melancia", "abacaxi"],
    fatores: fatores(960, 1, 0.9),
  },
  {
    termos: ["batata", "mandioca", "cenoura", "beterraba", "inhame"],
    fatores: fatores(390, 0.4, 0.3),
  },
  { termos: ["pao", "paes", "trigo", "farinha"], fatores: fatores(1600, 1.6, 3.9) },
  { termos: ["feijao", "feijoes", "lentilha"], fatores: fatores(4000, 1.8, 15.6) },
  { termos: ["leite", "iogurte"], fatores: fatores(1000, 3.2, 9) },
  { termos: ["ovo"], fatores: fatores(3300, 4.7, 6.3) },
];

const PADRAO = fatores(1000, 1, 0.2);

function palavras(texto: string): string[] {
  return texto
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter(Boolean);
}

/** Reconhece o alimento dentro da descrição ("Tomates maduros"). Com mais de um, usa a média. */
export function buscarFatoresLocais(tipoAlimento: string): FatoresAmbientais | null {
  const presentes = new Set(palavras(tipoAlimento));
  const achados = BASE_LOCAL.filter(({ termos }) =>
    termos.some((t) => presentes.has(t) || presentes.has(`${t}s`)),
  ).map((item) => item.fatores);

  if (achados.length === 0) return null;

  const media = (campo: keyof FatoresAmbientais) =>
    achados.reduce((soma, f) => soma + f[campo], 0) / achados.length;

  return fatores(
    media("aguaVirtualLitroPorKg"),
    media("co2KgPorKg"),
    media("areaAgricolaM2PorKg"),
  );
}

export async function estimarFatoresAmbientais(
  tipoAlimento: string,
): Promise<FatoresAmbientais> {
  const local = buscarFatoresLocais(tipoAlimento);
  if (local) return local;

  const prompt = `
    Para o alimento ${JSON.stringify(tipoAlimento)}, forneça em JSON:
    - aguaVirtualLitroPorKg (litros de água por kg)
    - co2KgPorKg (kg de CO2 equivalente por kg)
    - areaAgricolaM2PorKg (metros quadrados de área agrícola por kg)
    Use médias globais confiáveis.
  `;
  try {
    return fatoresSchema.parse(
      await gerarJSON<unknown>(prompt, {
        systemInstruction: "Você é um especialista em pegada ambiental de alimentos.",
        temperature: 0.2,
      }),
    );
  } catch {
    return PADRAO;
  }
}
