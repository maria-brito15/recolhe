"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ItemNav } from "./navegacao";

const ICONES: Record<string, string> = {
  Painel: "M4 11l8-7 8 7v9h-5v-6H9v6H4z",
  Excedentes: "M8 3h8l4 4v14H4V7zM12 7.5v.01M8 13h8M8 17h5",
  Prever: "M4 19l6-7 4 4 6-9M15 7h5v5",
  Rota: "M6 20a2 2 0 100-4 2 2 0 000 4zM18 8a2 2 0 100-4 2 2 0 000 4zM8 18h7a3 3 0 000-6H9a3 3 0 010-6h7",
  Cadastro: "M12 11a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 3.5-6.5 8-6.5s8 2.5 8 6.5",
  Administração: "M4 7h10M18 7h2M4 17h2M10 17h10M16 9.5v-5M8 19.5v-5",
};

function useAtivo() {
  const caminho = usePathname();
  return (href: string) => caminho === href || caminho.startsWith(`${href}/`);
}

export function LinksTopo({ itens }: { itens: ItemNav[] }) {
  const ativo = useAtivo();
  return (
    <nav aria-label="Principal" className="hidden items-center gap-1 md:flex">
      {itens.map(({ href, texto }) => (
        <Link
          key={href}
          href={href}
          aria-current={ativo(href) ? "page" : undefined}
          className="rounded-full px-4 py-2.5 font-medium hover:bg-papel-3 aria-[current=page]:bg-manteiga"
        >
          {texto}
        </Link>
      ))}
    </nav>
  );
}

/** Barra inferior do celular, ao alcance do polegar. */
export function BarraInferior({ itens }: { itens: ItemNav[] }) {
  const ativo = useAtivo();
  return (
    <nav
      aria-label="Principal"
      className="sobre-cor fixed inset-x-0 bottom-0 z-40 flex bg-tinta pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {itens.map(({ href, texto }) => (
        <Link
          key={href}
          href={href}
          aria-current={ativo(href) ? "page" : undefined}
          className="flex min-h-16 flex-1 flex-col items-center justify-center gap-1 text-xs font-semibold text-papel aria-[current=page]:bg-manteiga aria-[current=page]:text-tinta"
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path d={ICONES[texto]} />
          </svg>
          {texto}
        </Link>
      ))}
    </nav>
  );
}
