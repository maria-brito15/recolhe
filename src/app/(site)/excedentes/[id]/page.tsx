"use client";

import { use, useState } from "react";
import { useSession } from "next-auth/react";
import { useBuscarExcedente } from "@/lib/hooks/useExcedentes";
import { useListarMatches, useGerarMatches, useAtualizarStatusMatch } from "@/lib/hooks/useMatch";
import { Cartao } from "@/components/ui/Cartao";
import { SeloStatusExcedente } from "@/components/ui/Selo";
import { Botao } from "@/components/ui/Botao";
import { CartaoMatch } from "@/components/excedentes/CartaoMatch";
import { EstadoVazio } from "@/components/ui/EstadoVazio";

const ROTULO_TIPO_ESTAB: Record<string, string> = {
  FEIRA: "Feira",
  MERCADO: "Mercado",
  PRODUTOR: "Produtor",
};

function formatarData(data: Date | string) {
  return new Date(data).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function DetalheExcedentePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { data: session } = useSession();
  const [avisoSemNovosMatches, setAvisoSemNovosMatches] = useState(false);
  const { data, carregando, erro, executar: recarregar } = useBuscarExcedente(id);
  const {
    data: dadosMatches,
    carregando: carregandoMatches,
    executar: recarregarMatches,
  } = useListarMatches({ excedenteId: id, size: 50 });

  const { executar: gerarMatches, carregando: gerandoMatches, erro: erroGerarMatches } = useGerarMatches();
  const { executar: atualizarStatus, carregando: atualizandoStatus } = useAtualizarStatusMatch();

  const excedente = data?.excedente;
  const usuario = session?.user;
  const ehDono = usuario && excedente && usuario.estabelecimentoId === excedente.estabelecimentoId;
  const ehInstituicao = usuario?.role === "INSTITUICAO";

  async function aoGerarMatches() {
    const resultado = await gerarMatches("/api/match", { excedenteId: id });
    if (resultado && resultado.matches.length === 0) {
      setAvisoSemNovosMatches(true);
    } else {
      setAvisoSemNovosMatches(false);
    }
    recarregarMatches();
    recarregar();
  }

  async function aoMudarStatus(matchId: string, status: "CONFIRMADO" | "CONCLUIDO" | "CANCELADO") {
    await atualizarStatus(`/api/match/${matchId}`, { status });
    recarregarMatches();
    recarregar();
  }

  if (carregando) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-16 w-full">
        <div className="h-8 w-40 bg-creme-alto-2 rounded animate-pulse mb-4" />
        <div className="h-64 bg-creme-alto-2 rounded-2xl animate-pulse" />
      </div>
    );
  }

  if (erro || !excedente) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-16 w-full">
        <EstadoVazio
          titulo="Excedente não encontrado"
          texto="Ele pode ter sido removido ou o link está incorreto."
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-12 w-full flex-1">
      <Cartao etiqueta className="p-7 sm:p-9 anim-subir">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <span className="text-xs uppercase tracking-widest text-lima-alta">
              {excedente.estabelecimento ? ROTULO_TIPO_ESTAB[excedente.estabelecimento.tipo] : "Excedente"}
            </span>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl tracking-tight">
              {excedente.tipoAlimento}
            </h1>
            <p className="mt-1 text-grafite-suave">
              {excedente.estabelecimento?.nome ?? "Estabelecimento"}
            </p>
          </div>
          <SeloStatusExcedente status={excedente.status} />
        </div>

        <div className="mt-8 grid grid-cols-2 gap-6">
          <div>
            <p className="text-xs uppercase tracking-wide text-grafite-suave/70 mb-1">Quantidade</p>
            <p className="tipo-num text-2xl text-lima-alta font-semibold">
              {excedente.quantidadeKg} kg
            </p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-grafite-suave/70 mb-1">Previsto até</p>
            <p className="text-lg text-grafite">{formatarData(excedente.previstoPara)}</p>
          </div>
        </div>

        {ehDono && excedente.status === "DISPONIVEL" && (
          <div className="mt-8 pt-6 border-t border-linha">
            <Botao carregando={gerandoMatches} onClick={aoGerarMatches}>
              Buscar instituições próximas
            </Botao>
            <p className="mt-2 text-xs text-grafite-suave/70">
              Prioriza instituições mais próximas do seu estabelecimento, com chance maior de ficarem à frente na fila.
            </p>
            {erroGerarMatches && (
              <p className="mt-3 text-sm text-ambar-alta bg-ambar-clara border border-ambar/30 rounded-lg px-3 py-2">
                {erroGerarMatches}
              </p>
            )}
            {!erroGerarMatches && avisoSemNovosMatches && (
              <p className="mt-3 text-sm text-grafite-suave bg-creme-alto border border-linha rounded-lg px-3 py-2">
                Nenhuma instituição nova foi encontrada — todas as compatíveis já estão na fila deste excedente.
              </p>
            )}
          </div>
        )}
      </Cartao>

      <div className="mt-10">
        <h2 className="font-display text-2xl mb-4">
          {ehInstituicao ? "Sua posição na fila" : "Instituições na fila"}
        </h2>

        {carregandoMatches && (
          <div className="space-y-2">
            {[1, 2].map((i) => (
              <div key={i} className="h-16 bg-creme-alto-2 rounded-xl animate-pulse" />
            ))}
          </div>
        )}

        {!carregandoMatches && (!dadosMatches || dadosMatches.matches.length === 0) && (
          <EstadoVazio
            titulo="Nenhuma instituição na fila ainda"
            texto={
              ehDono
                ? "Clique em “Buscar instituições próximas” para iniciar o match."
                : "Volte em breve — o estabelecimento pode iniciar o match a qualquer momento."
            }
          />
        )}

        {!carregandoMatches && dadosMatches && dadosMatches.matches.length > 0 && (
          <div className="space-y-2">
            {dadosMatches.matches.map((match) => (
              <CartaoMatch
                key={match.id}
                match={match}
                podeAgir={Boolean(ehDono || (ehInstituicao && usuario?.instituicaoId === match.instituicaoId))}
                carregandoAcao={atualizandoStatus}
                aoConfirmar={() => aoMudarStatus(match.id, "CONFIRMADO")}
                aoConcluir={() => aoMudarStatus(match.id, "CONCLUIDO")}
                aoCancelar={() => aoMudarStatus(match.id, "CANCELADO")}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
