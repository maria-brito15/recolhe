import type { Session } from "next-auth";

const CHAVE = process.env.NEXT_PUBLIC_DEMO_IDIOMA === "en" ? "recolhe-demo-sessao-en" : "recolhe-demo-sessao";
const ouvintes = new Set<() => void>();
let texto: string | null | undefined;
let sessao: Session | null = null;

export function lerSessao(): Session | null {
  const atual = localStorage.getItem(CHAVE);
  // A mesma referência enquanto nada muda: o React compara por identidade.
  if (atual !== texto) {
    texto = atual;
    sessao = atual ? (JSON.parse(atual) as Session) : null;
  }
  return sessao;
}

export function gravarSessao(nova: Session | null): void {
  if (nova) localStorage.setItem(CHAVE, JSON.stringify(nova));
  else localStorage.removeItem(CHAVE);
  ouvintes.forEach((avisar) => avisar());
}

export function ouvirSessao(avisar: () => void): () => void {
  ouvintes.add(avisar);
  window.addEventListener("storage", avisar);
  return () => {
    ouvintes.delete(avisar);
    window.removeEventListener("storage", avisar);
  };
}
