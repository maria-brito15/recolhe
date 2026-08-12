// lib/query-string.ts

export function montarQuery<T extends object>(filtros: T): string {
  const params = new URLSearchParams();
  Object.entries(filtros as Record<string, unknown>).forEach(([chave, valor]) => {
    if (valor !== undefined && valor !== null && valor !== "") {
      params.set(chave, String(valor));
    }
  });
  return params.toString();
}
