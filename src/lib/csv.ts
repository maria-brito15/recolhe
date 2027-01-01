// lib/csv.ts

const BOM_UTF8 = "\uFEFF";

function escaparCampoCsv(valor: unknown): string {
  if (valor === null || valor === undefined) return "";

  let texto = valor instanceof Date ? valor.toISOString() : String(valor);

  // Um nome como "=HYPERLINK(...)" viraria fórmula ao abrir na planilha.
  if (typeof valor === "string" && /^[=+\-@\t\r]/.test(texto)) texto = `'${texto}`;

  if (/[",;\n\r]/.test(texto)) {
    return `"${texto.replace(/"/g, '""')}"`;
  }
  return texto;
}

export function linhaCsv(campos: unknown[]): string {
  return campos.map(escaparCampoCsv).join(",");
}

export function blocoCsv(
  titulo: string | null,
  colunas: string[],
  linhas: unknown[][],
): string {
  const partes: string[] = [];
  if (titulo) partes.push(linhaCsv([titulo]));
  partes.push(linhaCsv(colunas));
  for (const linha of linhas) partes.push(linhaCsv(linha));
  return partes.join("\r\n");
}

export function montarArquivoCsv(blocos: string[]): string {
  return BOM_UTF8 + blocos.join("\r\n\r\n") + "\r\n";
}
