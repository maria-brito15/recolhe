// lib/destino.ts

/** Só aceita caminhos do próprio site: "//outro.com" e "https://outro.com" viram o padrão. */
export function destinoInterno(valor: string | string[] | undefined, padrao = "/dashboard"): string {
  if (typeof valor !== "string" || !valor.startsWith("/")) return padrao;
  const base = "http://interno.invalid";
  try {
    const url = new URL(valor, base);
    return url.origin === base ? `${url.pathname}${url.search}` : padrao;
  } catch {
    return padrao;
  }
}
