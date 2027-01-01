"use client";

import Link from "next/link";

export function Faixa() {
  return (
    <aside aria-label="Sobre esta versão" className="sobre-cor bg-tinta text-papel">
      <p className="mx-auto max-w-6xl px-4 py-2 text-sm sm:px-6">
        <strong className="text-manteiga">Demonstração.</strong> Tudo roda no seu navegador, sem servidor.{" "}
        <Link href="/demonstracao" className="inline-block py-1 font-semibold underline underline-offset-4">
          Contas de teste e como funciona
        </Link>
      </p>
    </aside>
  );
}
