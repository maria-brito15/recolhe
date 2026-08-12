export function Estatistica({
  valor,
  rotulo,
  sufixo = "",
  tom = "grafite",
}: {
  valor: string;
  rotulo: string;
  sufixo?: string;
  tom?: "grafite" | "lima" | "ambar";
}) {
  const corValor =
    tom === "lima" ? "text-lima-alta" : tom === "ambar" ? "text-ambar-alta" : "text-grafite";

  return (
    <div className="flex flex-col gap-1">
      <div className={`tipo-num text-4xl sm:text-5xl font-semibold ${corValor}`}>
        {valor}
        {sufixo && <span className="text-xl ml-1 font-normal text-grafite-suave">{sufixo}</span>}
      </div>
      <div className="text-sm text-grafite-suave uppercase tracking-wide">{rotulo}</div>
    </div>
  );
}
