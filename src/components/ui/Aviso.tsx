import { ReactNode } from "react";

const TONS = {
  erro: "bg-erro-clara text-erro",
  sucesso: "bg-folha-clara text-folha",
  info: "bg-manteiga-clara text-tinta",
};

/** Resultado de uma ação. Erro interrompe o leitor de tela; os demais esperam a vez. */
export function Aviso({ tom, children }: { tom: keyof typeof TONS; children: ReactNode }) {
  return (
    <p
      role={tom === "erro" ? "alert" : "status"}
      className={`rounded-xl px-4 py-3 text-sm font-medium ${TONS[tom]}`}
    >
      {children}
    </p>
  );
}
