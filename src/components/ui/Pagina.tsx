import { ReactNode } from "react";

/** Moldura das telas internas: largura, respiro da barra inferior e título. */
export function Pagina({
  titulo,
  descricao,
  acao,
  estreita = false,
  children,
}: {
  titulo: string;
  descricao?: string;
  acao?: ReactNode;
  estreita?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={`mx-auto w-full flex-1 px-4 pt-8 pb-16 sm:px-6 sm:pt-12 ${estreita ? "max-w-2xl" : "max-w-6xl"}`}
    >
      <div className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="max-w-2xl">
          <h1 className="cartaz text-5xl sm:text-6xl">{titulo}</h1>
          {descricao && <p className="mt-3 text-tinta-suave sm:text-lg">{descricao}</p>}
        </div>
        {acao}
      </div>
      {children}
    </div>
  );
}
