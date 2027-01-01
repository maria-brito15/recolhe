"use client";

import { useSession } from "next-auth/react";
import { Mapa } from "@/components/mapa/Mapa";
import { Aviso } from "@/components/ui/Aviso";
import { Botao, BotaoLink } from "@/components/ui/Botao";
import { Linhas } from "@/components/ui/Esqueleto";
import { EstadoVazio } from "@/components/ui/EstadoVazio";
import { Pagina } from "@/components/ui/Pagina";
import { PrecisaEntrar } from "@/components/ui/PrecisaEntrar";
import { useAtualizarStatusMatch, useRotaColeta } from "@/lib/hooks/useMatch";
import { formatarKg } from "@/lib/rotulos";
import type { PontoMapa } from "@/components/mapa/MapaInterno";
import type { ParadaRota, RotaColetaResponse } from "@/services/rota.service";

/** Duas coletas no mesmo endereço dividem um marcador; senão, uma esconderia o número da outra. */
function pontosDasParadas(paradas: ParadaRota[]): PontoMapa[] {
  const porLocal = new Map<string, PontoMapa>();
  paradas.forEach(({ latitude, longitude, estabelecimentoNome }, i) => {
    const chave = `${latitude},${longitude}`;
    const existente = porLocal.get(chave);
    if (existente) existente.marca += `,${i + 1}`;
    else porLocal.set(chave, { latitude, longitude, titulo: estabelecimentoNome, marca: String(i + 1) });
  });
  return [...porLocal.values()];
}

/** Abre o trajeto no aplicativo de mapas de quem dirige. */
function linkDeNavegacao({ partida, paradas }: RotaColetaResponse): string {
  const ponto = (p: { latitude: number; longitude: number }) => `${p.latitude},${p.longitude}`;
  const params = new URLSearchParams({
    api: "1",
    origin: ponto(partida),
    destination: ponto(partida),
    waypoints: paradas.filter((p) => !p.foraDaCapacidade).map(ponto).join("|"),
    travelmode: "driving",
  });
  return `https://www.google.com/maps/dir/?${params}`;
}

export default function RotaPage() {
  const { data: session, status } = useSession();
  const instituicaoId = session?.user?.instituicaoId ?? null;
  const { data, erro, executar } = useRotaColeta(instituicaoId);
  const concluir = useAtualizarStatusMatch();

  if (status !== "loading" && !instituicaoId) {
    return <PrecisaEntrar titulo="Rota de coleta" texto="A rota aparece para contas de instituição." />;
  }

  const rota = data?.rota;

  async function aoColetar(matchId: string) {
    await concluir.executar(`/api/match/${matchId}`, { status: "CONCLUIDO" });
    await executar();
  }

  return (
    <Pagina
      titulo="Rota de coleta"
      acao={
        rota &&
        rota.paradas.length > 0 && (
          <BotaoLink href={linkDeNavegacao(rota)} target="_blank" rel="noopener noreferrer">
            Abrir no Google Maps
          </BotaoLink>
        )
      }
    >
      {erro && <Aviso tom="erro">{erro}</Aviso>}
      {!rota && !erro && <Linhas quantidade={4} />}
      {rota && rota.paradas.length === 0 && (
        <EstadoVazio
          titulo="Nenhuma retirada marcada"
          texto="Aceite um convite no painel e a parada entra aqui, na melhor ordem."
          acao={<BotaoLink href="/dashboard">Ver convites</BotaoLink>}
        />
      )}
      {rota && rota.paradas.length > 0 && (
        <div className="grid items-start gap-8 lg:grid-cols-[3fr_2fr]">
          <Mapa
            className="h-72 sm:h-96 lg:h-[34rem]"
            circuito
            pontos={[
              { ...rota.partida, titulo: `Saída: ${rota.partida.nome}`, marca: "S", base: true },
              ...pontosDasParadas(rota.paradas),
            ]}
          />
          <div>
            <p className="font-display text-2xl font-bold">
              {rota.distanciaTotalKm.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} km, cerca de{" "}
              {Math.round(rota.duracaoTotalMin)} min
            </p>
            {rota.metodo === "aproximada" && (
              <p className="mt-1 text-sm text-tinta-suave">
                Distância em linha reta. Pelas ruas o trajeto é maior.
              </p>
            )}
            {concluir.erro && (
              <div className="mt-4">
                <Aviso tom="erro">{concluir.erro}</Aviso>
              </div>
            )}
            <ol className="mt-5 space-y-3">
              {rota.paradas.map((parada, i) => (
                <li key={parada.matchId} className="flex gap-4 rounded-2xl border border-linha p-4">
                  <span className="marcador shrink-0" aria-hidden="true">
                    {i + 1}
                  </span>
                  <div className="min-w-0">
                    <h2 className="font-display text-lg leading-tight font-bold">
                      {parada.estabelecimentoNome}
                    </h2>
                    <p className="mt-1 text-sm text-tinta-suave">
                      {parada.tipoAlimento}, {formatarKg(parada.quantidadeKg)}
                    </p>
                    {parada.foraDaCapacidade && (
                      <p className="mt-1 text-sm font-semibold">Não cabe nesta viagem: volte para buscar.</p>
                    )}
                    <Botao
                      tamanho="sm"
                      variante="secundario"
                      className="mt-3"
                      disabled={concluir.carregando}
                      onClick={() => aoColetar(parada.matchId)}
                    >
                      Já buscamos
                    </Botao>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </Pagina>
  );
}
