// lib/erro-api.ts

interface CorpoErro {
  erro?: unknown;
  detalhes?: { fieldErrors?: Record<string, string[] | undefined> } | string;
}

/** Primeira mensagem de cada campo recusado pela validação da API. */
export function errosPorCampo(corpo: unknown): Record<string, string> {
  const detalhes = (corpo as CorpoErro | null)?.detalhes;
  if (typeof detalhes !== "object" || !detalhes?.fieldErrors) return {};

  return Object.fromEntries(
    Object.entries(detalhes.fieldErrors).flatMap(([campo, mensagens]) =>
      mensagens?.[0] ? [[campo, mensagens[0]]] : [],
    ),
  );
}

export function mensagemDeErro(corpo: unknown, padrao = "Não foi possível concluir. Tente de novo."): string {
  const [primeiro] = Object.values(errosPorCampo(corpo));
  if (primeiro) return primeiro;

  const { erro, detalhes } = (corpo ?? {}) as CorpoErro;
  if (typeof detalhes === "string") return detalhes;
  return typeof erro === "string" ? erro : padrao;
}
