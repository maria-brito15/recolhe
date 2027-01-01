import type { ReactNode } from "react";
import { FormasAlimento } from "@/components/ui/Alimento";

const TRACO = { stroke: "#1d1512", strokeWidth: 3.5, strokeLinejoin: "round", strokeLinecap: "round" } as const;

const PASSOS: { titulo: string; texto: string; cena: ReactNode }[] = [
  {
    titulo: "Você publica a sobra",
    texto: "Alimento, quantos kg e até que horas dá para buscar. São três campos no celular.",
    cena: (
      <>
        <path d="M44 12h52l16 16v92H28V28z" fill="#ffcf33" {...TRACO} />
        <circle cx="70" cy="27" r="6" fill="#fff" {...TRACO} />
        <g transform="translate(40 42) scale(.95)">
          <FormasAlimento nome="tomate" />
        </g>
      </>
    ),
  },
  {
    titulo: "Três instituições são chamadas",
    texto: "As mais próximas têm mais chance de vir primeiro, e só entra quem tem espaço para a quantidade.",
    cena: (
      <g {...TRACO}>
        <path d="M8 58h40v34H8z" fill="#fff" />
        <path d="M8 58l20 18 20-18" fill="none" />
        <path d="M92 58h40v34H92z" fill="#fff" />
        <path d="M92 58l20 18 20-18" fill="none" />
        <path d="M38 34h64v52H38z" fill="#ffcf33" />
        <path d="M38 34l32 28 32-28" fill="none" />
        <circle cx="102" cy="34" r="12" fill="#d22b14" />
      </g>
    ),
  },
  {
    titulo: "Ninguém respondeu? A fila anda",
    texto: "Cada convite vale duas horas. Depois disso, passa sozinho para a próxima instituição.",
    cena: (
      <g {...TRACO}>
        <path d="M40 20L22 34M100 20l18 14" fill="none" strokeWidth="9" />
        <circle cx="70" cy="68" r="46" fill="#d22b14" />
        <circle cx="70" cy="68" r="34" fill="#fff" />
        <path d="M70 68V34A34 34 0 0 1 99 85z" fill="#ffcf33" />
        <path d="M70 46v22l18 11" fill="none" strokeWidth="5" />
      </g>
    ),
  },
  {
    titulo: "Alguém confirma e busca",
    texto: "Os outros convites se encerram na hora, e a coleta entra no seu relatório de impacto.",
    cena: (
      <>
        <g transform="translate(26 14) scale(.8)">
          <FormasAlimento nome="cenoura" />
        </g>
        <g transform="translate(66 12) scale(.8)">
          <FormasAlimento nome="folhas" />
        </g>
        <g {...TRACO}>
          <path d="M22 62h96v38c0 12-8 20-20 20H42c-12 0-20-8-20-20z" fill="#2446a6" />
          <path d="M98 62h20v38c0 12-8 20-20 20H84c10-8 14-30 14-58z" fill="#17307a" stroke="none" />
          <path d="M16 54h108v12H16z" fill="#5f7fd6" />
          <path d="M22 78H8M118 78h14" fill="none" strokeWidth="9" />
        </g>
      </>
    ),
  },
];

export function Passos() {
  return (
    <section id="como-funciona" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
      <h2 className="cartaz max-w-3xl text-5xl sm:text-7xl">Da banca à panela no mesmo dia</h2>
      <ol className="mt-12 grid gap-x-12 gap-y-10 md:grid-cols-2">
        {PASSOS.map(({ titulo, texto, cena }) => (
          <li key={titulo} className="flex items-start gap-5 border-t-2 border-tinta pt-6">
            <svg viewBox="0 0 140 130" className="w-24 shrink-0 sm:w-32" aria-hidden="true">
              {cena}
            </svg>
            <div>
              <h3 className="font-display text-2xl leading-tight font-bold">{titulo}</h3>
              <p className="mt-2 text-lg text-tinta-suave">{texto}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
