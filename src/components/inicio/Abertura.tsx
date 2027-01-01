"use client";

import { useState } from "react";
import { FormasAlimento, type NomeAlimento } from "@/components/ui/Alimento";
import { ChamadaAbertura } from "./Chamadas";
import { Toldo } from "./Toldo";

export interface ItemDaBanca {
  desenho: NomeAlimento;
  nome: string;
  curto: string;
  kg: number;
  pregao: string;
  aguaPorKg: number;
  co2PorKg: number;
  refeicoesPorKg: number;
}

const PASSO_KG = 2;
const MAXIMO_KG = 200;
const numero = (valor: number, casas = 0) =>
  valor.toLocaleString("pt-BR", { maximumFractionDigits: casas });

export function Abertura({ itens, logado }: { itens: ItemDaBanca[]; logado: boolean }) {
  const [indice, setIndice] = useState(0);
  const [kgs, setKgs] = useState(() => itens.map((i) => i.kg));
  const item = itens[indice];
  const kg = kgs[indice];

  const mudarKg = (delta: number) =>
    setKgs((atuais) =>
      atuais.map((k, i) => (i === indice ? Math.min(MAXIMO_KG, Math.max(PASSO_KG, k + delta)) : k)),
    );

  return (
    <section className="sobre-cor overflow-hidden bg-tomate text-papel">
      <Toldo id="toldo-abertura" />
      <div className="mx-auto grid max-w-6xl items-center gap-x-12 gap-y-10 px-4 pt-8 sm:px-6 lg:grid-cols-[7fr_5fr] lg:pt-10">
        <div>
          <h1 className="cartaz text-[clamp(4rem,19vw,8rem)] text-manteiga lg:text-[clamp(5rem,7.4vw,6.4rem)]">
            <span className="block">Sobrou?</span> Tem quem busque.
          </h1>
          <p className="mt-6 max-w-xl text-xl">
            A xepa da feira ainda é comida boa. Publique o que não vendeu, e o ReColhe chama as
            cozinhas solidárias, ONGs e bancos de alimentos por perto.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <ChamadaAbertura logado={logado} />
          </div>
        </div>

        <div className="mx-auto w-full max-w-sm text-tinta">
          <div key={item.desenho} className="etiqueta etiqueta-balanca bg-manteiga px-7 pb-6 [--furo:var(--color-tomate)]">
            <p className="text-center text-sm font-semibold">Quanto sobrou hoje?</p>
            <div className="mt-2 flex items-center justify-between gap-2">
              <BotaoKg rotulo={`Menos ${PASSO_KG} kg`} onClick={() => mudarKg(-PASSO_KG)} disabled={kg <= PASSO_KG}>
                <path d="M5 12h14" />
              </BotaoKg>
              <p className="cartaz tipo-num text-8xl">
                {numero(kg)}
                <span className="ml-1 text-4xl">kg</span>
              </p>
              <BotaoKg rotulo={`Mais ${PASSO_KG} kg`} onClick={() => mudarKg(PASSO_KG)} disabled={kg >= MAXIMO_KG}>
                <path d="M5 12h14M12 5v14" />
              </BotaoKg>
            </div>
            <p className="mt-2 text-center font-display text-3xl leading-none font-extrabold">{item.nome}</p>
            <div aria-live="polite">
              <p className="mt-4 border-y-2 border-tinta py-3 text-center text-lg leading-snug font-semibold">
                Dá umas <span className="cartaz text-3xl">{numero(kg * item.refeicoesPorKg)}</span> refeições
              </p>
              <p className="mt-3 text-center text-sm">
                e não joga fora {numero(kg * item.aguaPorKg)} litros de água e {numero(kg * item.co2PorKg, 1)} kg de
                CO₂e usados para produzir. Estimativa.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto mt-8 max-w-6xl px-2 sm:px-6">
        <p className="text-center font-display text-lg font-bold sm:text-2xl" aria-live="polite">
          “{item.pregao}”
        </p>
        <div role="group" aria-label="Escolha o que sobrou na banca" className="mt-4 grid grid-cols-4 gap-1 sm:gap-5">
          {itens.map((opcao, i) => (
            <button
              key={opcao.desenho}
              type="button"
              aria-pressed={i === indice}
              onClick={() => setIndice(i)}
              className="caixote group cursor-pointer text-tinta"
            >
              <Caixote desenho={opcao.desenho} />
              <span className="caixote-placa">{opcao.curto}</span>
            </button>
          ))}
        </div>
      </div>
      <div aria-hidden="true" className="h-5 border-t-[3px] border-tinta bg-[#b9782f] sm:h-7" />
    </section>
  );
}

function BotaoKg({
  rotulo,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { rotulo: string }) {
  return (
    <button
      type="button"
      aria-label={rotulo}
      className="grid size-12 shrink-0 cursor-pointer place-items-center rounded-full border-2 border-tinta hover:bg-tinta hover:text-manteiga focus-visible:outline-anil! disabled:cursor-not-allowed disabled:opacity-40"
      {...props}
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
        {children}
      </svg>
    </button>
  );
}

/** Fileira de trás primeiro, para os da frente cobrirem. x, y, tamanho e giro. */
const PILHA = [
  [44, 22, 1, -14], [84, 8, 1.05, 8], [124, 20, 1, 22],
  [14, 48, 1.1, 10], [60, 42, 1.15, -6], [106, 44, 1.1, 14], [142, 52, 0.95, -18],
];

function Caixote({ desenho }: { desenho: NomeAlimento }) {
  return (
    <svg viewBox="0 0 220 176" className="block w-full overflow-visible" aria-hidden="true">
      <g className="caixote-pilha">
        {PILHA.map(([x, y, tamanho, giro]) => (
          <g key={`${x}-${y}`} transform={`translate(${x} ${y}) scale(${tamanho}) rotate(${giro} 32 32)`}>
            <FormasAlimento nome={desenho} />
          </g>
        ))}
      </g>
      <g stroke="#1d1512" strokeWidth="3.5" strokeLinejoin="round">
        <path d="M6 96h208v36H6z" fill="#dda15a" />
        <path d="M10 138h200v38H10z" fill="#c98a3d" />
        <path d="M6 88h20v88H6zM194 88h20v88h-20z" fill="#e9b878" />
      </g>
      <g fill="#1d1512">
        <circle cx="16" cy="106" r="2.5" />
        <circle cx="16" cy="156" r="2.5" />
        <circle cx="204" cy="106" r="2.5" />
        <circle cx="204" cy="156" r="2.5" />
      </g>
    </svg>
  );
}
