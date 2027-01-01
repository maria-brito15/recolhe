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
    <div className="flex items-start justify-between gap-4 flex-wrap px-4 sm:px-8 pt-8 pb-6 border-b border-linha">
      <div>
        <p className="text-sm text-tinta-suave">{eyebrow}</p>
        <h1 className="mt-1 cartaz text-4xl sm:text-5xl">{titulo}</h1>
        {descricao && <p className="mt-2 text-tinta-suave max-w-xl">{descricao}</p>}
      </div>
      {acao}
    </div>
  );
}
