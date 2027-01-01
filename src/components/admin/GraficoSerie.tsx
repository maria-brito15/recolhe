const DIAS = 30;

/** Kg por dia nos últimos 30 dias, com os dias sem coleta aparecendo como vazios. */
export function GraficoSerie({
  dados,
  altura = 120,
}: {
  dados: { data: string; kg: number }[];
  altura?: number;
}) {
  if (dados.length === 0) {
    return <p className="text-sm text-tinta-suave">Nenhuma coleta concluída no período.</p>;
  }

  const porDia = new Map(dados.map((d) => [d.data, d.kg]));
  const maximo = Math.max(...dados.map((d) => d.kg), 1);
  const ultimo = new Date(dados[dados.length - 1].data).getTime();
  const dias = Array.from({ length: DIAS }, (_, i) => {
    const data = new Date(ultimo - (DIAS - 1 - i) * 86_400_000).toISOString().slice(0, 10);
    return { data, kg: porDia.get(data) ?? 0 };
  });
  const total = dados.reduce((soma, d) => soma + d.kg, 0);
  const rotulo = (data: string) => data.slice(5).split("-").reverse().join("/");

  return (
    <figure>
      <div
        role="img"
        aria-label={`${total.toLocaleString("pt-BR")} kg coletados, maior dia com ${maximo.toLocaleString("pt-BR")} kg`}
        className="flex items-end gap-0.5 border-b border-tinta"
        style={{ height: altura }}
      >
        {dias.map(({ data, kg }) => (
          <div
            key={data}
            title={`${rotulo(data)}: ${kg.toLocaleString("pt-BR")} kg`}
            className="flex h-full flex-1 items-end hover:bg-papel-3"
          >
            <div
              className="w-full rounded-t-sm bg-tomate"
              style={{ height: kg > 0 ? `max(3px, ${(kg / maximo) * 100}%)` : 0 }}
            />
          </div>
        ))}
      </div>
      <figcaption className="mt-2 flex justify-between text-xs text-tinta-suave">
        <span>{rotulo(dias[0].data)}</span>
        <span>{rotulo(dias[DIAS - 1].data)}</span>
      </figcaption>
    </figure>
  );
}
