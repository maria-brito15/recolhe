import { ReactNode } from "react";

type Tom = "lima" | "ambar" | "ardosia" | "vermelho" | "neutro";

const TONS: Record<Tom, string> = {
  lima: "bg-lima/15 text-lima-alta border-lima/30",
  ambar: "bg-ambar/15 text-ambar-alta border-ambar/30",
  ardosia: "bg-ardosia/20 text-ardosia-alta border-ardosia/40",
  vermelho: "bg-vermelho/15 text-vermelho border-vermelho/30",
  neutro: "bg-creme-alto-2 text-grafite-suave border-linha",
};

const TOM_STATUS_EXCEDENTE: Record<string, Tom> = {
  DISPONIVEL: "lima",
  RESERVADO: "ambar",
  COLETADO: "ardosia",
  EXPIRADO: "vermelho",
};

const TOM_STATUS_MATCH: Record<string, Tom> = {
  FILA: "neutro",
  PENDENTE: "ambar",
  CONFIRMADO: "lima",
  CONCLUIDO: "ardosia",
  CANCELADO: "vermelho",
  EXPIRADO: "vermelho",
};

const ROTULO_STATUS: Record<string, string> = {
  DISPONIVEL: "Disponível",
  RESERVADO: "Reservado",
  COLETADO: "Coletado",
  EXPIRADO: "Expirado",
  FILA: "Na fila",
  PENDENTE: "Pendente",
  CONFIRMADO: "Confirmado",
  CONCLUIDO: "Concluído",
  CANCELADO: "Cancelado",
};

export function Selo({
  children,
  tom = "neutro",
  ponto = false,
}: {
  children: ReactNode;
  tom?: Tom;
  ponto?: boolean;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${TONS[tom]}`}
    >
      {ponto && (
        <span
          className={`h-1.5 w-1.5 rounded-full ${
            tom === "lima"
              ? "bg-lima-alta anim-pulso"
              : tom === "ambar"
                ? "bg-ambar-alta"
                : tom === "vermelho"
                  ? "bg-vermelho"
                  : "bg-grafite-suave"
          }`}
        />
      )}
      {children}
    </span>
  );
}

export function SeloStatusExcedente({ status }: { status: string }) {
  return (
    <Selo tom={TOM_STATUS_EXCEDENTE[status] ?? "neutro"} ponto={status === "DISPONIVEL"}>
      {ROTULO_STATUS[status] ?? status}
    </Selo>
  );
}

export function SeloStatusMatch({ status }: { status: string }) {
  return (
    <Selo tom={TOM_STATUS_MATCH[status] ?? "neutro"}>
      {ROTULO_STATUS[status] ?? status}
    </Selo>
  );
}
