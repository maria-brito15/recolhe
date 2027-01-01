export function Estatistica({
  valor,
  rotulo,
  sufixo,
}: {
  valor: number;
  rotulo: string;
  sufixo?: string;
}) {
  return (
    <div className="flex min-w-0 flex-col-reverse justify-end gap-1">
      <dt className="text-sm text-balance sm:text-base">{rotulo}</dt>
      <dd className="cartaz tipo-num text-4xl sm:text-5xl">
        {valor.toLocaleString("pt-BR", { maximumFractionDigits: 0 })}
        {sufixo && <span className="ml-1 text-2xl">{sufixo}</span>}
      </dd>
    </div>
  );
}
