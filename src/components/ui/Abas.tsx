"use client";

import { useState, ReactNode } from "react";

interface Aba {
  id: string;
  rotulo: string;
  conteudo: ReactNode;
}

export function Abas({ abas, abaInicial }: { abas: Aba[]; abaInicial?: string }) {
  const [ativa, setAtiva] = useState(abaInicial ?? abas[0]?.id);

  return (
    <div>
      <div
        role="tablist"
        className="inline-flex items-center gap-1 p-1 rounded-xl bg-creme-alto border border-linha"
      >
        {abas.map((aba) => (
          <button
            key={aba.id}
            role="tab"
            aria-selected={ativa === aba.id}
            onClick={() => setAtiva(aba.id)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              ativa === aba.id
                ? "bg-lima text-creme shadow-sm"
                : "text-grafite-suave hover:text-grafite"
            }`}
          >
            {aba.rotulo}
          </button>
        ))}
      </div>

      <div className="mt-10 anim-subir" key={ativa}>
        {abas.find((a) => a.id === ativa)?.conteudo}
      </div>
    </div>
  );
}
