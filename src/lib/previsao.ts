// lib/previsao.ts

export function preverExcedenteKg(
  historicoVendasKg: number[],
  estoqueAtualKg: number,
): number {
  if (historicoVendasKg.length === 0) return 0;

  const mediaVendas =
    historicoVendasKg.reduce((soma, valor) => soma + valor, 0) /
    historicoVendasKg.length;

  const excedentePrevisto = estoqueAtualKg - mediaVendas;
  return excedentePrevisto > 0 ? Number(excedentePrevisto.toFixed(2)) : 0;
}
