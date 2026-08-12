import Link from "next/link";
import { Cartao } from "@/components/ui/Cartao";
import { SeloStatusExcedente } from "@/components/ui/Selo";
import type { Excedente } from "@/types/api";

const ROTULO_TIPO_ESTAB: Record<string, string> = {
  FEIRA: "Feira",
  MERCADO: "Mercado",
  PRODUTOR: "Produtor",
};

function formatarData(data: Date | string) {
  return new Date(data).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function CartaoExcedente({
  excedente,
}: {
  excedente: Excedente & { distanciaKm?: number | null };
}) {
  return (
    <Link href={`/excedentes/${excedente.id}`} className="group block">
      <Cartao
        etiqueta
        className="p-5 h-full flex flex-col gap-3 transition-colors group-hover:border-lima/40"
      >
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display text-xl leading-snug">
            {excedente.tipoAlimento}
          </h3>
          <SeloStatusExcedente status={excedente.status} />
        </div>

        <div className="flex items-baseline gap-1.5">
          <span className="tipo-num text-3xl font-semibold text-lima-alta">
            {excedente.quantidadeKg}
          </span>
          <span className="text-sm text-grafite-suave">kg disponíveis</span>
        </div>

        <div className="mt-auto pt-3 border-t border-linha flex flex-col gap-1.5 text-sm text-grafite-suave">
          <div className="flex items-center justify-between">
            <span>
              {excedente.estabelecimento
                ? `${ROTULO_TIPO_ESTAB[excedente.estabelecimento.tipo]} · ${excedente.estabelecimento.nome}`
                : "Estabelecimento"}
            </span>
            {excedente.distanciaKm != null && (
              <span className="tipo-num text-xs text-ardosia-alta shrink-0 ml-2">
                {excedente.distanciaKm.toFixed(1)} km
              </span>
            )}
          </div>
          <div className="text-xs text-grafite-suave/70">
            Previsto até {formatarData(excedente.previstoPara)}
          </div>
        </div>
      </Cartao>
    </Link>
  );
}
