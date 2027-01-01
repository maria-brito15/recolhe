"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { Estatistica } from "@/components/dashboard/Estatistica";
import { CartaoConvite } from "@/components/excedentes/CartaoConvite";
import { CartaoExcedente } from "@/components/excedentes/CartaoExcedente";
import { FormularioNovoExcedente } from "@/components/forms/FormularioNovoExcedente";
import { Aviso } from "@/components/ui/Aviso";
import { Botao, BotaoLink } from "@/components/ui/Botao";
import { GradeEsqueletos, Linhas } from "@/components/ui/Esqueleto";
import { EstadoVazio } from "@/components/ui/EstadoVazio";
import { Modal } from "@/components/ui/Modal";
import { Pagina } from "@/components/ui/Pagina";
import { PrecisaEntrar } from "@/components/ui/PrecisaEntrar";
import { useListarExcedentes } from "@/lib/hooks/useExcedentes";
import { useListarMatches, useMetrics } from "@/lib/hooks/useMatch";
import type { FiltrosMatches } from "@/types/api";

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const usuario = session?.user;

  if (status === "unauthenticated") {
    return <PrecisaEntrar titulo="Painel" texto="Seus excedentes e convites ficam aqui." />;
  }
  if (!usuario) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6">
        <GradeEsqueletos quantidade={3} />
      </div>
    );
  }

  const nome = usuario.name?.split(" ")[0] ?? "por aí";
  return (
    <>
      {usuario.instituicaoId ? (
        <PainelInstituicao nome={nome} />
      ) : usuario.estabelecimentoId ? (
        <PainelDoador nome={nome} estabelecimentoId={usuario.estabelecimentoId} />
      ) : (
        <Pagina
          titulo={`Olá, ${nome}`}
          acao={<BotaoLink href="/admin">Abrir administração</BotaoLink>}
        >
          <ListaConvites titulo="Últimos convites da rede" filtros={{ size: 8 }} vazio="Nenhum convite ainda." />
        </Pagina>
      )}
      <Impacto />
    </>
  );
}

function PainelDoador({ nome, estabelecimentoId }: { nome: string; estabelecimentoId: string }) {
  const [publicando, setPublicando] = useState(false);
  const [convites, setConvites] = useState<number | null>(null);
  const { data, carregando, erro, executar } = useListarExcedentes({
    estabelecimentoId,
    size: 6,
    ordenarPor: "criadoEm",
    ordem: "desc",
  });

  return (
    <Pagina
      titulo={`Olá, ${nome}. Sobrou algo hoje?`}
      acao={
        <Botao tamanho="lg" onClick={() => setPublicando(true)}>
          Publicar excedente
        </Botao>
      }
    >
      {convites !== null && (
        <div className="mb-6">
          <Aviso tom={convites > 0 ? "sucesso" : "info"}>
            {convites > 0
              ? `Publicado. ${convites === 1 ? "1 instituição entrou" : `${convites} instituições entraram`} na lista de convites.`
              : "Publicado, mas não há instituição por perto com espaço para esta quantidade. Abra o excedente para convidar de novo mais tarde."}
          </Aviso>
        </div>
      )}

      <h2 className="mb-4 font-display text-2xl font-bold">Seus últimos excedentes</h2>
      {carregando && <GradeEsqueletos quantidade={3} />}
      {erro && <Aviso tom="erro">{erro}</Aviso>}
      {data && data.excedentes.length === 0 && (
        <EstadoVazio
          titulo="Nada publicado ainda"
          texto="Diga o que sobrou, quantos kg e até quando dá para buscar. Os convites saem na hora."
        />
      )}
      {data && data.excedentes.length > 0 && (
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {data.excedentes.map((excedente) => (
            <li key={excedente.id}>
              <CartaoExcedente excedente={excedente} />
            </li>
          ))}
        </ul>
      )}

      <Modal aberto={publicando} aoFechar={() => setPublicando(false)} titulo="Publicar excedente">
        <FormularioNovoExcedente
          estabelecimentoId={estabelecimentoId}
          aoCriar={(total) => {
            setPublicando(false);
            setConvites(total);
            void executar();
          }}
        />
      </Modal>
    </Pagina>
  );
}

function PainelInstituicao({ nome }: { nome: string }) {
  // Responder a um convite muda as três listas.
  const [versao, setVersao] = useState(0);
  const aoMudar = () => setVersao((v) => v + 1);

  return (
    <Pagina titulo={`Olá, ${nome}`}>
      <div key={versao} className="grid items-start gap-10 lg:grid-cols-2">
        <ListaConvites
          titulo="Esperando a sua resposta"
          filtros={{ status: "PENDENTE", size: 20, ordenarPor: "expiraEm", ordem: "asc" }}
          vazio="Nenhum convite agora. Quando sobrar algo por perto, aparece aqui e no seu e-mail."
          podeAgir
          aoMudar={aoMudar}
        />
        <ListaConvites
          titulo="Para buscar"
          filtros={{ status: "CONFIRMADO", size: 20 }}
          vazio="Nenhuma retirada marcada."
          podeAgir
          aoMudar={aoMudar}
          acao={
            <BotaoLink href="/rota" variante="secundario" tamanho="sm">
              Ver rota
            </BotaoLink>
          }
        />
        <div className="lg:col-span-2">
          <ListaConvites
            titulo="Já buscados"
            filtros={{ status: "CONCLUIDO", size: 5 }}
            vazio="As coletas concluídas ficam registradas aqui."
          />
        </div>
      </div>
    </Pagina>
  );
}

function ListaConvites({
  titulo,
  filtros,
  vazio,
  podeAgir,
  aoMudar,
  acao,
}: {
  titulo: string;
  filtros: FiltrosMatches;
  vazio: string;
  podeAgir?: boolean;
  aoMudar?: () => void;
  acao?: React.ReactNode;
}) {
  const { data, carregando, erro } = useListarMatches(filtros);
  const temConvites = !!data && data.matches.length > 0;

  return (
    <section>
      <div className="mb-4 flex min-h-10 flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-2xl font-bold">{titulo}</h2>
        {temConvites && acao}
      </div>
      {carregando && <Linhas quantidade={2} />}
      {erro && <Aviso tom="erro">{erro}</Aviso>}
      {data && !temConvites && <p className="rounded-2xl bg-papel-2 p-5 text-tinta-suave">{vazio}</p>}
      {temConvites && (
        <ul className="space-y-3">
          {data.matches.map((match) => (
            <CartaoConvite key={match.id} match={match} titulo="alimento" podeAgir={podeAgir} aoMudar={aoMudar} />
          ))}
        </ul>
      )}
    </section>
  );
}

function Impacto() {
  const metricas = useMetrics().data?.metrics;

  return (
    <section className="bg-papel-2">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        {metricas && (
          <>
            <h2 className="font-display text-2xl font-bold">A rede até agora</h2>
            <dl className="mt-6 grid grid-cols-2 gap-6 lg:grid-cols-4">
              <Estatistica valor={metricas.totalKgRecuperados} sufixo="kg" rotulo="de alimento coletado" />
              <Estatistica valor={metricas.totalPessoasBeneficiadas} rotulo="refeições possíveis" />
              <Estatistica valor={metricas.totalCo2EvitadoKg} sufixo="kg" rotulo="de CO₂e evitado (estimativa)" />
              <Estatistica valor={metricas.totalMatchesConcluidos} rotulo="coletas concluídas" />
            </dl>
          </>
        )}
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <h3 className="mr-2 font-semibold">Seu relatório de impacto</h3>
          <a
            href="/api/relatorios/ods?formato=pdf"
            download
            className="inline-flex min-h-11 items-center rounded-full border-2 border-tinta px-5 font-semibold hover:bg-tinta hover:text-papel"
          >
            Baixar PDF
          </a>
          <a
            href="/api/relatorios/ods?formato=csv"
            download
            className="inline-flex min-h-11 items-center rounded-full border-2 border-tinta px-5 font-semibold hover:bg-tinta hover:text-papel"
          >
            Baixar CSV
          </a>
        </div>
      </div>
    </section>
  );
}
