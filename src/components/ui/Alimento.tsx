import type { ReactNode } from "react";

export type NomeAlimento = "tomate" | "banana" | "folhas" | "pao" | "cenoura" | "graos" | "sacola";

/** Desenhos de cartaz de feira: cor chapada, sombra de um lado só e contorno de tinta. Quadro 64x64. */
const DESENHOS: Record<NomeAlimento, ReactNode> = {
  tomate: (
    <>
      <path d="M32 16c16-5 27 5 27 19 0 15-12 24-27 24S5 50 5 35c0-14 11-24 27-19z" fill="#e23a1f" />
      <path d="M52 20c4 4 6 9 6 15 0 14-11 23-26 23-6 0-12-1-16-4 22 3 39-10 36-34z" fill="#a81f0c" stroke="none" />
      <path d="M15 31c1-5 4-8 8-9" stroke="#fff" strokeWidth="4" />
      <path d="M32 17c-4 5-10 6-15 4 4-4 8-6 13-6-1-4 0-8 3-11 2 4 2 7 1 11 5-1 10 1 14 5-6 3-12 2-16-3z" fill="#1a6b43" />
    </>
  ),
  banana: (
    <>
      <path d="M44 6c3 1 5 3 5 6 9 16 2 38-19 45-9 3-18 2-24-3 15-1 27-9 32-21 3-8 4-15 3-23z" fill="#ffcf33" />
      <path d="M48 14c7 16-1 35-20 42-8 3-16 2-21-2 21 2 39-13 41-40z" fill="#d99a12" stroke="none" />
      <path d="M44 6c3 1 5 3 5 6l-8-2z" fill="#1d1512" />
      <path d="M30 41l3-3M38 30l1-4" strokeWidth="3" />
    </>
  ),
  folhas: (
    <>
      <path d="M32 60C14 54 4 38 8 20c5 0 8 2 10 5 0-9 5-17 14-21 9 4 14 12 14 21 2-3 5-5 10-5 4 18-6 34-24 40z" fill="#3b9a5c" />
      <path d="M46 25c2-3 5-5 10-5 4 18-6 34-24 40 12-9 16-21 14-35z" fill="#1a6b43" stroke="none" />
      <path d="M32 58V18M32 44l11-10M32 44L21 34M32 31l7-7M32 31l-7-7" stroke="#def2e5" strokeWidth="2.5" />
    </>
  ),
  pao: (
    <>
      <path d="M8 45C2 36 9 25 22 17 36 8 51 6 57 14s0 22-14 31-29 9-35 0z" fill="#e0a04e" />
      <path d="M57 14c6 8 0 22-14 31-13 8-27 9-34 2 30-2 47-17 48-33z" fill="#b06f26" stroke="none" />
      <path d="M19 27c5 0 8 3 9 8M30 19c5 0 8 3 9 8M42 13c4 0 7 3 8 7" stroke="#fff1c2" strokeWidth="4" />
    </>
  ),
  cenoura: (
    <>
      <path d="M41 23c7 7 4 13-3 19C28 50 16 56 6 59c3-10 8-22 16-32 6-8 12-11 19-4z" fill="#f08a24" />
      <path d="M42 24c6 7 3 12-4 18C28 50 17 55 8 58c16-10 30-20 34-34z" fill="#c45f0c" stroke="none" />
      <path d="M24 35l6 5M17 45l5 4" strokeWidth="2.5" />
      <path d="M40 24c-3-8 0-15 6-20 2 4 3 8 1 12 4-3 9-3 13 0-3 6-10 10-20 8z" fill="#3b9a5c" />
    </>
  ),
  graos: (
    <>
      <path d="M14 20h36c8 14 9 27 4 39H10c-5-12-4-25 4-39z" fill="#f0e2c4" />
      <path d="M46 20h4c8 14 9 27 4 39H40c8-12 9-25 6-39z" fill="#cdb78a" stroke="none" />
      <path d="M12 9c6 3 10 3 14 1 4 2 8 2 12 0 4 2 8 2 14-1l-3 11H15z" fill="#f0e2c4" />
      <ellipse cx="25" cy="40" rx="5" ry="3.5" fill="#7a3b1d" />
      <ellipse cx="37" cy="36" rx="5" ry="3.5" fill="#7a3b1d" />
      <ellipse cx="34" cy="47" rx="5" ry="3.5" fill="#7a3b1d" />
    </>
  ),
  sacola: (
    <>
      <path d="M22 24V14c0-6 4-9 10-9s10 3 10 9v10" />
      <path d="M9 22h46l-4 37H13z" fill="#fff" />
      <path d="M45 22h10l-4 37H38z" fill="#d9d2cc" stroke="none" />
      <path d="M9 22h46l-4 37H13z" />
      <path d="M32 50c-9-5-11-10-8-13 3-3 7-1 8 2 1-3 5-5 8-2 3 3 1 8-8 13z" fill="#d22b14" stroke="none" />
    </>
  ),
};

const TERMOS: [RegExp, NomeAlimento][] = [
  [/tomate/, "tomate"],
  [/banana|fruta|manga|mam[aã]o|laranja|ma[cç][aã]|abacaxi|melancia/, "banana"],
  [/cenoura|batata|mandioca|beterraba|inhame|raiz/, "cenoura"],
  [/p[aã]o|p[aã]es|bolo|trigo|farinha|massa/, "pao"],
  [/verdura|legume|folha|alface|couve|repolho|hortali|abobrinha|pepino|piment/, "folhas"],
  [/arroz|feij|gr[aã]o|lentilha|cereal/, "graos"],
];

/** Escolhe o desenho pela descrição livre. O que não reconhece vira sacola. */
export function desenhoDe(tipoAlimento: string): NomeAlimento {
  const texto = tipoAlimento.toLowerCase();
  return TERMOS.find(([termo]) => termo.test(texto))?.[1] ?? "sacola";
}

/** Só as formas, para compor dentro de outro SVG. */
export function FormasAlimento({ nome }: { nome: NomeAlimento }) {
  return (
    <g fill="none" stroke="#1d1512" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      {DESENHOS[nome]}
    </g>
  );
}

export function Alimento({ nome, className = "size-16" }: { nome: NomeAlimento; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={`shrink-0 overflow-visible ${className}`} aria-hidden="true">
      <FormasAlimento nome={nome} />
    </svg>
  );
}
