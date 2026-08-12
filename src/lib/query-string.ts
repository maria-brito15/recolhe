// lib/query-string.ts

/**
 * Monta uma query string a partir de um objeto de filtros, ignorando
 * chaves com valor undefined, null ou string vazia. Aceita qualquer
 * objeto simples (incluindo interfaces sem index signature).
 */
export function montarQuery<T extends object>(filtros: T): string {
  const params = new URLSearchParams();
  Object.entries(filtros as Record<string, unknown>).forEach(([chave, valor]) => {
    if (valor !== undefined && valor !== null && valor !== "") {
      params.set(chave, String(valor));
    }
  });
  return params.toString();
}
