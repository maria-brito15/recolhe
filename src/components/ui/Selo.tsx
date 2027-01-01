import { ReactNode } from "react";

type Tom = "folha" | "manteiga" | "anil" | "erro" | "neutro";

const TONS: Record<Tom, string> = {
  folha: "bg-folha text-papel",
  manteiga: "bg-manteiga text-tinta",
  anil: "bg-anil-clara text-anil",
  erro: "bg-erro-clara text-erro",
  neutro: "bg-papel-3 text-tinta",
};

const STATUS: Record<string, { rotulo: string; tom: Tom }> = {
  DISPONIVEL: { rotulo: "Disponível", tom: "folha" },
  RESERVADO: { rotulo: "Reservado", tom: "manteiga" },
  COLETADO: { rotulo: "Coletado", tom: "anil" },
  EXPIRADO: { rotulo: "Expirado", tom: "erro" },
  FILA: { rotulo: "Na fila", tom: "neutro" },
  PENDENTE: { rotulo: "Aguardando resposta", tom: "manteiga" },
  CONFIRMADO: { rotulo: "Vai buscar", tom: "folha" },
  CONCLUIDO: { rotulo: "Coletado", tom: "anil" },
  CANCELADO: { rotulo: "Cancelado", tom: "neutro" },
};

export function Selo({ children, tom = "neutro" }: { children: ReactNode; tom?: Tom }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${TONS[tom]}`}
    >
      {children}
    </span>
  );
}

/** Serve para excedentes e convites. */
export function SeloStatus({ status }: { status: string }) {
  const { rotulo, tom } = STATUS[status] ?? { rotulo: status, tom: "neutro" as const };
  return <Selo tom={tom}>{rotulo}</Selo>;
}
