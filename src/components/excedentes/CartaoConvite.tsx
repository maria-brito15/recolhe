"use client";

import { useState } from "react";
import Link from "next/link";
import { Aviso } from "@/components/ui/Aviso";
import { Botao } from "@/components/ui/Botao";
import { Modal } from "@/components/ui/Modal";
import { SeloStatus } from "@/components/ui/Selo";
import { useAtualizarStatusMatch } from "@/lib/hooks/useMatch";
import { formatarKg, formatarPrazo, ROTULO_TIPO_INSTITUICAO } from "@/lib/rotulos";
import type { Match } from "@/types/api";

/** Um convite, visto por quem recebe (título é o alimento) ou por quem doa (título é a instituição). */
export function CartaoConvite({
  match,
  titulo,
  podeAgir = false,
  aoMudar,
}: {
  match: Match;
  titulo: "alimento" | "instituicao";
  podeAgir?: boolean;
  aoMudar?: () => void;
}) {
  const { executar, carregando, erro } = useAtualizarStatusMatch();
  const [confirmando, setConfirmando] = useState(false);
  const { excedente, instituicao, status } = match;

  async function mudar(novo: "CONFIRMADO" | "CONCLUIDO" | "CANCELADO") {
    await executar(`/api/match/${match.id}`, { status: novo });
    setConfirmando(false);
    // Recarrega também na falha: o motivo costuma ser outra pessoa ter respondido antes.
    aoMudar?.();
  }

  const detalhes =
    titulo === "alimento"
      ? [excedente?.estabelecimento?.nome, excedente && formatarKg(excedente.quantidadeKg)]
      : [instituicao && ROTULO_TIPO_INSTITUICAO[instituicao.tipo]];
  if (match.distanciaKm != null) {
    detalhes.push(`${match.distanciaKm.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} km`);
  }

  return (
    <li className="rounded-2xl border border-linha p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <h3 className="font-display text-lg leading-tight font-bold">
            {titulo === "alimento" ? (
              <Link href={`/excedentes/${match.excedenteId}`} className="underline-offset-4 hover:underline">
                {excedente?.tipoAlimento ?? "Excedente"}
              </Link>
            ) : (
              (instituicao?.nome ?? "Instituição")
            )}
          </h3>
          <p className="mt-1 text-sm text-tinta-suave">{detalhes.filter(Boolean).join(", ")}</p>
        </div>
        <SeloStatus status={status} />
      </div>

      {status === "PENDENTE" && match.expiraEm && (
        <p className="mt-2 text-sm font-semibold">
          Responder até {formatarPrazo(match.expiraEm)}
        </p>
      )}
      {status === "CONFIRMADO" && titulo === "alimento" && excedente && (
        <p className="mt-2 text-sm font-semibold">Buscar até {formatarPrazo(excedente.previstoPara)}</p>
      )}

      {podeAgir && (status === "PENDENTE" || status === "CONFIRMADO") && (
        <div className="mt-4 flex flex-wrap gap-2">
          {status === "PENDENTE" ? (
            <>
              <Botao carregando={carregando} onClick={() => mudar("CONFIRMADO")}>
                Vamos buscar
              </Botao>
              <Botao variante="secundario" disabled={carregando} onClick={() => mudar("CANCELADO")}>
                Recusar
              </Botao>
            </>
          ) : (
            <>
              <Botao carregando={carregando} onClick={() => mudar("CONCLUIDO")}>
                Já buscamos
              </Botao>
              <Botao variante="secundario" disabled={carregando} onClick={() => setConfirmando(true)}>
                Desistir
              </Botao>
            </>
          )}
        </div>
      )}
      {erro && (
        <div className="mt-3">
          <Aviso tom="erro">{erro}</Aviso>
        </div>
      )}

      <Modal aberto={confirmando} aoFechar={() => setConfirmando(false)} titulo="Desistir da retirada?">
        <p>
          O alimento volta a ficar disponível e convidamos outras instituições. Vocês não recebem este
          convite de novo agora.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Botao variante="perigo" carregando={carregando} onClick={() => mudar("CANCELADO")}>
            Desistir
          </Botao>
          <Botao variante="secundario" onClick={() => setConfirmando(false)}>
            Manter a retirada
          </Botao>
        </div>
      </Modal>
    </li>
  );
}
