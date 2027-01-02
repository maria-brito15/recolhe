import { ReactNode } from "react";

export function Tabela({ children }: { children: ReactNode }) {
  return (
    <div role="region" aria-label="Tabela" tabIndex={0} className="overflow-x-auto rounded-2xl border border-linha">
      <table className="w-full text-sm border-collapse">{children}</table>
    </div>
  );
}

export function TabelaCabecalho({ colunas }: { colunas: string[] }) {
  return (
    <thead>
      <tr className="bg-papel-3 text-left text-xs uppercase tracking-wide text-tinta-suave">
        {colunas.map((c) => (
          <th key={c} className="px-4 py-3 font-medium whitespace-nowrap">
            {c}
          </th>
        ))}
      </tr>
    </thead>
  );
}

export function TabelaLinha({ children, aoClicar }: { children: ReactNode; aoClicar?: () => void }) {
  return (
    <tr
      onClick={aoClicar}
      className={`border-t border-linha ${
        aoClicar ? "cursor-pointer hover:bg-papel-3 transition-colors" : ""
      }`}
    >
      {children}
    </tr>
  );
}

export function TabelaCelula({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <td className={`px-4 py-3 align-middle ${className}`}>{children}</td>;
}
