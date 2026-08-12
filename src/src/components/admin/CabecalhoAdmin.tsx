import { ReactNode } from "react";

export function CabecalhoAdmin({
  eyebrow,
  titulo,
  descricao,
  acao,
}: {
  eyebrow: ReactNode;
  titulo: string;
  descricao?: string;
  acao?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 flex-wrap px-8 pt-10 pb-6 border-b border-linha">
      <div>
        <span className="text-xs uppercase tracking-widest text-ambar-alta">{eyebrow}</span>
        <h1 className="mt-2 font-display text-3xl tracking-tight">{titulo}</h1>
        {descricao && <p className="mt-2 text-grafite-suave max-w-xl">{descricao}</p>}
      </div>
      {acao}
    </div>
  );
}
