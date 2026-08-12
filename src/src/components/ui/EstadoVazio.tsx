import { ReactNode } from "react";

export function EstadoVazio({
  titulo,
  texto,
  acao,
}: {
  titulo: string;
  texto: string;
  acao?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center text-center gap-3 py-20 px-6 border border-dashed border-linha rounded-2xl">
      <svg width="40" height="40" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="text-grafite-suave/50">
        <path
          d="M4 8L12 4L20 8V16L12 20L4 16V8Z"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path d="M4 8L12 12L20 8" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M12 12V20" stroke="currentColor" strokeWidth="1.4" />
      </svg>
      <h3 className="font-display text-xl text-grafite">{titulo}</h3>
      <p className="text-sm text-grafite-suave max-w-sm">{texto}</p>
      {acao}
    </div>
  );
}
