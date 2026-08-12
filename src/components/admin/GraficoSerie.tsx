"use client";

export function GraficoSerie({
  dados,
  altura = 120,
}: {
  dados: { data: string; kg: number }[];
  altura?: number;
}) {
  if (dados.length === 0) {
    return (
      <div
        className="flex items-center justify-center text-sm text-grafite-suave/60 border border-dashed border-linha rounded-xl"
        style={{ height: altura }}
      >
        Sem dados no período
      </div>
    );
  }

  const largura = 600;
  const max = Math.max(...dados.map((d) => d.kg), 1);
  const passo = dados.length > 1 ? largura / (dados.length - 1) : 0;

  const pontos = dados.map((d, i) => {
    const x = dados.length > 1 ? i * passo : largura / 2;
    const y = altura - (d.kg / max) * (altura - 12) - 4;
    return { x, y, ...d };
  });

  const linha = pontos.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
  const area = `${linha} L ${pontos[pontos.length - 1].x} ${altura} L ${pontos[0].x} ${altura} Z`;

  return (
    <svg
      viewBox={`0 0 ${largura} ${altura}`}
      className="w-full"
      style={{ height: altura }}
      preserveAspectRatio="none"
      role="img"
      aria-label="Série de kg recuperados por dia"
    >
      <defs>
        <linearGradient id="gradienteSerie" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--color-lima)" stopOpacity="0.35" />
          <stop offset="100%" stopColor="var(--color-lima)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill="url(#gradienteSerie)" />
      <path d={linha} fill="none" stroke="var(--color-lima-alta)" strokeWidth="2" />
      {pontos.map((p) => (
        <circle key={p.data} cx={p.x} cy={p.y} r="2.5" fill="var(--color-lima-alta)" />
      ))}
    </svg>
  );
}
