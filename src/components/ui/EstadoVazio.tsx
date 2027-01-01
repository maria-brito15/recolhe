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
    <div className="flex flex-col items-start gap-3 rounded-2xl bg-papel-2 p-6 sm:p-8">
      <h3 className="font-display text-xl font-bold">{titulo}</h3>
      <p className="max-w-md text-tinta-suave">{texto}</p>
      {acao}
    </div>
  );
}
