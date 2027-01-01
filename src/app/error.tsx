"use client";

import { Botao } from "@/components/ui/Botao";

export default function Erro({ reset }: { error: Error; reset: () => void }) {
  return (
    <main
      id="conteudo"
      className="mx-auto flex w-full max-w-xl flex-1 flex-col items-start justify-center gap-4 px-6 py-20"
    >
      <h1 className="cartaz text-5xl">Algo falhou por aqui.</h1>
      <p className="text-tinta-suave">
        Não foi possível abrir esta página. Tente de novo; se continuar, volte em alguns minutos.
      </p>
      <Botao onClick={reset}>Tentar de novo</Botao>
    </main>
  );
}
