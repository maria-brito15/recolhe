import { SeloStatusMatch } from "@/components/ui/Selo";
import { Botao } from "@/components/ui/Botao";
import type { Match } from "@/types/api";

const ROTULO_TIPO_INST: Record<string, string> = {
  ONG: "ONG",
  BANCO_DE_ALIMENTOS: "Banco de alimentos",
  COZINHA_SOLIDARIA: "Cozinha solidária",
};

export function CartaoMatch({
  match,
  podeAgir = false,
  aoConfirmar,
  aoConcluir,
  aoCancelar,
  carregandoAcao = false,
}: {
  match: Match;
  podeAgir?: boolean;
  aoConfirmar?: () => void;
  aoConcluir?: () => void;
  aoCancelar?: () => void;
  carregandoAcao?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-linha bg-creme-alto-2 px-4 py-3.5">
      <div className="min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="font-medium text-grafite truncate">
            {match.instituicao?.nome ?? "Instituição"}
          </p>
          <SeloStatusMatch status={match.status} />
        </div>
        <p className="text-xs text-grafite-suave mt-0.5">
          {match.instituicao ? ROTULO_TIPO_INST[match.instituicao.tipo] : ""}
          {match.distanciaKm != null && (
            <span className="tipo-num"> · {match.distanciaKm.toFixed(1)} km</span>
          )}
          {match.posicao != null && <span> · posição {match.posicao} na fila</span>}
        </p>
      </div>

      {podeAgir && (
        <div className="flex items-center gap-2 shrink-0">
          {match.status === "PENDENTE" && aoConfirmar && (
            <Botao tamanho="sm" carregando={carregandoAcao} onClick={aoConfirmar}>
              Confirmar
            </Botao>
          )}
          {match.status === "CONFIRMADO" && aoConcluir && (
            <Botao tamanho="sm" carregando={carregandoAcao} onClick={aoConcluir}>
              Marcar coletado
            </Botao>
          )}
          {(match.status === "PENDENTE" || match.status === "CONFIRMADO") && aoCancelar && (
            <Botao tamanho="sm" variante="fantasma" carregando={carregandoAcao} onClick={aoCancelar}>
              Cancelar
            </Botao>
          )}
        </div>
      )}
    </div>
  );
}
