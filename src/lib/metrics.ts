// lib/metrics.ts

export const REFEICOES_POR_KG = 2.5;

const CO2_EVITADO_POR_KG = 2.5;

export function estimarPessoasBeneficiadas(totalKg: number): number {
  return Math.round(totalKg * REFEICOES_POR_KG);
}

export function estimarCo2EvitadoKg(totalKg: number): number {
  return Number((totalKg * CO2_EVITADO_POR_KG).toFixed(2));
}
