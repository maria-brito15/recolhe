"use client";

import { use, useState } from "react";
import { useSession } from "next-auth/react";
import { CartaoConvite } from "@/components/excedentes/CartaoConvite";
import { Alimento, desenhoDe } from "@/components/ui/Alimento";
import { Aviso } from "@/components/ui/Aviso";
import { Botao, BotaoLink } from "@/components/ui/Botao";
import { Linhas } from "@/components/ui/Esqueleto";
import { EstadoVazio } from "@/components/ui/EstadoVazio";
import { PrecisaEntrar } from "@/components/ui/PrecisaEntrar";
import { SeloStatus } from "@/components/ui/Selo";
import { useBuscarExcedente } from "@/lib/hooks/useExcedentes";
import { useGerarMatches, useListarMatches } from "@/lib/hooks/useMatch";
import { formatarPrazo, ROTULO_TIPO_ESTABELECIMENTO } from "@/lib/rotulos";

export default function DetalheExcedentePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: session, status } = useSession();
  const usuario = session?.user;
  const excedenteBusca = useBuscarExcedente(usuario ? id : null);
  const convitesBusca = useListarMatches(
    usuario ? { excedenteId: id, size: 50, ordenarPor: "criadoEm", ordem: "asc" } : null,
  );
  const gerar = useGerarMatches();
  const [convidadas, setConvidadas] = useState<number | null>(null);

  if (status === "unauthenticated") {
    return <PrecisaEntrar titulo="Excedente" texto="Entre para ver este alimento e responder ao convite." />;
  }

  const excedente = excedenteBusca.data?.excedente;
  if (!excedente) {
    return (
      <div className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6">
        {excedenteBusca.erro ? (
          <EstadoVazio
            titulo="Não encontramos este excedente"
            texto={excedenteBusca.erro}
            acao={<BotaoLink href="/excedentes">Ver excedentes</BotaoLink>}
          />
        ) : (
          <Linhas quantidade={4} />
        )}
      </div>
    );
  }

  const ehDono = usuario?.estabelecimentoId === excedente.estabelecimentoId;
  const ehAdmin = usuario?.role === "ADMIN";
  const ehInstituicao = usuario?.role === "INSTITUICAO";
  const convites = convitesBusca.data?.matches ?? [];
  const disponivel = excedente.status === "DISPONIVEL";

  const recarregar = () => {
    void excedenteBusca.executar();
    void convitesBusca.executar();
  };

  async function aoConvidar() {
    const resultado = await gerar.executar("/api/match", { excedenteId: id });
    setConvidadas(resultado ? resultado.matches.length : null);
    recarregar();
  }

  return (
    <div className="mx-auto grid w-full max-w-6xl flex-1 items-start gap-10 px-4 pt-8 pb-16 sm:px-6 sm:pt-12 lg:grid-cols-[5fr_6fr]">
      <section
        className={`etiqueta flex flex-col gap-6 px-6 pb-8 sm:px-8 ${disponivel ? "bg-manteiga" : "bg-papel-3"}`}
      >
        <div className="flex items-center justify-between gap-4">
          <p className="cartaz tipo-num text-8xl sm:text-9xl">
            {excedente.quantidadeKg.toLocaleString("pt-BR")}
            <span className="ml-2 text-5xl">kg</span>
          </p>
          <Alimento nome={desenhoDe(excedente.tipoAlimento)} className="size-24 sm:size-32" />
        </div>
        <h1 className="font-display text-3xl leading-tight font-extrabold">{excedente.tipoAlimento}</h1>
        <dl className="grid gap-4 border-t-2 border-tinta pt-5">
          <div>
            <dt className="text-sm">Retirar até</dt>
            <dd className="text-lg font-semibold">{formatarPrazo(excedente.previstoPara)}</dd>
          </div>
          {excedente.estabelecimento && (
            <div>
              <dt className="text-sm">{ROTULO_TIPO_ESTABELECIMENTO[excedente.estabelecimento.tipo]}</dt>
              <dd className="text-lg font-semibold">{excedente.estabelecimento.nome}</dd>
            </div>
          )}
        </dl>
        <div>
          <SeloStatus status={excedente.status} />
        </div>
      </section>

      <section>
        <h2 className="font-display text-2xl font-bold">
          {ehInstituicao ? "Seu convite" : "Instituições convidadas"}
        </h2>

        {(ehDono || ehAdmin) && disponivel && (
          <div className="mt-4 flex flex-col items-start gap-3">
            <Botao variante="secundario" carregando={gerar.carregando} onClick={aoConvidar}>
              Convidar mais instituições
            </Botao>
            {gerar.erro && <Aviso tom="erro">{gerar.erro}</Aviso>}
            {convidadas !== null && (
              <Aviso tom={convidadas > 0 ? "sucesso" : "info"}>
                {convidadas > 0
                  ? `${convidadas} ${convidadas === 1 ? "instituição nova convidada" : "instituições novas convidadas"}.`
                  : "Nenhuma instituição nova por perto com espaço para esta quantidade."}
              </Aviso>
            )}
          </div>
        )}

        <div className="mt-5">
          {convitesBusca.carregando && <Linhas />}
          {convitesBusca.erro && <Aviso tom="erro">{convitesBusca.erro}</Aviso>}
          {convitesBusca.data && convites.length === 0 && (
            <EstadoVazio
              titulo={ehInstituicao ? "Vocês não têm convite para este" : "Ninguém convidado ainda"}
              texto={
                ehInstituicao
                  ? "Os convites saem por proximidade e pela quantidade que vocês conseguem receber."
                  : "Não havia instituição por perto com espaço para esta quantidade."
              }
            />
          )}
          <ul className="space-y-3">
            {convites.map((match) => (
              <CartaoConvite
                key={match.id}
                match={match}
                titulo="instituicao"
                podeAgir={ehAdmin || usuario?.instituicaoId === match.instituicaoId}
                aoMudar={recarregar}
              />
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
