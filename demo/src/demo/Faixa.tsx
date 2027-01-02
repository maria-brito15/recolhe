"use client";

import Link from "next/link";

const RAIZ = process.env.NEXT_PUBLIC_DEMO_RAIZ!;
const BASE = process.env.NEXT_PUBLIC_DEMO_BASE!;
const EM_INGLES = process.env.NEXT_PUBLIC_DEMO_IDIOMA === "en";
const OUTRA = EM_INGLES ? RAIZ : `${RAIZ}/en`;

/** Mesma tela no outro idioma. O detalhe de um registro volta para a lista: os bancos são separados. */
function trocarIdioma(e: React.MouseEvent) {
  e.preventDefault();
  window.location.assign(OUTRA + window.location.pathname.slice(BASE.length).replace(/\/ver\/$/, "/"));
}

export function Faixa() {
  return (
    <aside aria-label="Sobre esta versão" className="border-b-2 border-tinta bg-manteiga text-tinta">
      <p className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2 sm:px-6">
        <strong className="cartaz -rotate-2 border-[3px] border-tomate px-2 py-1 text-xl text-tomate-escuro">
          Demonstração
        </strong>
        <span className="text-sm sm:text-base">
          Dados fictícios, só no seu navegador.{" "}
          <Link href="/demonstracao" className="inline-block py-1 font-semibold underline underline-offset-4">
            Como funciona e contas de teste
          </Link>
        </span>
        <a
          href={`${OUTRA}/`}
          lang={EM_INGLES ? "pt-BR" : "en"}
          onClick={trocarIdioma}
          className="inline-block py-1 font-semibold underline underline-offset-4 sm:ml-auto"
        >
          English
        </a>
      </p>
    </aside>
  );
}
