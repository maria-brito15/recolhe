"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { useListarExcedentes } from "@/lib/hooks/useExcedentes";
import { useListarMatches } from "@/lib/hooks/useMatch";
import { useMetrics } from "@/lib/hooks/useMatch";
import { Cartao } from "@/components/ui/Cartao";
import { Botao } from "@/components/ui/Botao";
import { SeloStatusExcedente, SeloStatusMatch } from "@/components/ui/Selo";
import { EstadoVazio } from "@/components/ui/EstadoVazio";
import { Estatistica } from "@/components/dashboard/Estatistica";
import { FormularioNovoExcedente } from "@/components/forms/FormularioNovoExcedente";
import { GradeEsqueletos } from "@/components/ui/Esqueleto";

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const [mostrarForm, setMostrarForm] = useState(false);
  const usuario = session?.user;

  const ehEstabelecimento = usuario?.role === "ESTABELECIMENTO";
  const ehInstituicao = usuario?.role === "INSTITUICAO";

  const { data: metricsData } = useMetrics();

  const { data: excedentesData, carregando: carregandoExcedentes, executar: recarregarExcedentes } =
    useListarExcedentes(
      ehEstabelecimento && usuario?.estabelecimentoId
        ? { estabelecimentoId: usuario.estabelecimentoId, size: 6, ordenarPor: "criadoEm", ordem: "desc" }
        : { size: 0 },
    );

  const { data: matchesData, carregando: carregandoMatches } = useListarMatches(
    usuario ? { size: 8, ordenarPor: "criadoEm", ordem: "desc" } : { size: 0 },
  );

  if (status === "loading") {
    return (
      <div className="mx-auto max-w-6xl px-6 py-12 w-full">
        <GradeEsqueletos quantidade={3} />
      </div>
    );
  }

  if (!usuario) {
    return (
      <div className="mx-auto max-w-md px-6 py-24 w-full text-center">
        <EstadoVazio
          titulo="Você precisa entrar"
          texto="Faça login para acessar seu painel de excedentes e doações."
          acao={
            <Link href="/login">
              <Botao className="mt-2">Entrar</Botao>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-12 w-full flex-1">
      <div className="flex items-end justify-between gap-4 flex-wrap mb-10">
        <div>
          <span className="text-xs uppercase tracking-widest text-lima-alta">
            {ehEstabelecimento ? "Painel do estabelecimento" : ehInstituicao ? "Painel da instituição" : "Painel"}
          </span>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl tracking-tight">
            Olá, {usuario.name?.split(" ")[0] ?? "por aí"}
          </h1>
        </div>
        {ehEstabelecimento && usuario.estabelecimentoId && !mostrarForm && (
          <Botao onClick={() => setMostrarForm(true)}>+ Novo excedente</Botao>
        )}
      </div>

      {mostrarForm && usuario.estabelecimentoId && (
        <Cartao className="p-6 mb-10 anim-subir">
          <h2 className="font-display text-xl mb-4">Publicar novo excedente</h2>
          <FormularioNovoExcedente
            estabelecimentoId={usuario.estabelecimentoId}
            aoCriar={() => {
              setMostrarForm(false);
              recarregarExcedentes();
            }}
            aoCancelar={() => setMostrarForm(false)}
          />
        </Cartao>
      )}

      {/* Métricas globais da rede */}
      {metricsData && (
        <div className="mb-12 grid grid-cols-2 sm:grid-cols-4 gap-6 p-6 rounded-2xl border border-linha bg-creme-alto">
          <Estatistica
            valor={metricsData.metrics.totalKgRecuperados.toLocaleString("pt-BR")}
            sufixo="kg"
            rotulo="Recuperados na rede"
            tom="lima"
          />
          <Estatistica
            valor={metricsData.metrics.totalPessoasBeneficiadas.toLocaleString("pt-BR")}
            rotulo="Refeições possíveis"
          />
          <Estatistica
            valor={metricsData.metrics.totalCo2EvitadoKg.toLocaleString("pt-BR")}
            sufixo="kg"
            rotulo="CO₂ evitado"
            tom="ambar"
          />
          <Estatistica
            valor={metricsData.metrics.totalMatchesConcluidos.toLocaleString("pt-BR")}
            rotulo="Doações concluídas"
          />
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-10">
        {/* Meus excedentes (estabelecimento) */}
        {ehEstabelecimento && (
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-xl">Meus excedentes recentes</h2>
              <Link href="/excedentes" className="text-xs text-lima-alta hover:underline">
                Ver todos
              </Link>
            </div>

            {carregandoExcedentes && (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-14 bg-creme-alto-2 rounded-xl animate-pulse" />
                ))}
              </div>
            )}

            {!carregandoExcedentes && (!excedentesData || excedentesData.excedentes.length === 0) && (
              <EstadoVazio
                titulo="Nenhum excedente publicado"
                texto="Cadastre o que sobrou hoje e deixe instituições próximas encontrarem."
              />
            )}

            {!carregandoExcedentes && excedentesData && excedentesData.excedentes.length > 0 && (
              <div className="space-y-2">
                {excedentesData.excedentes.map((exc) => (
                  <Link
                    key={exc.id}
                    href={`/excedentes/${exc.id}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-linha bg-creme-alto px-4 py-3.5 hover:border-lima/40 transition-colors"
                  >
                    <div>
                      <p className="font-medium">{exc.tipoAlimento}</p>
                      <p className="tipo-num text-xs text-grafite-suave">{exc.quantidadeKg} kg</p>
                    </div>
                    <SeloStatusExcedente status={exc.status} />
                  </Link>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Matches / doações */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-xl">
              {ehInstituicao ? "Suas reservas" : "Doações em andamento"}
            </h2>
          </div>

          {carregandoMatches && (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-14 bg-creme-alto-2 rounded-xl animate-pulse" />
              ))}
            </div>
          )}

          {!carregandoMatches && (!matchesData || matchesData.matches.length === 0) && (
            <EstadoVazio
              titulo="Nada por aqui ainda"
              texto={
                ehInstituicao
                  ? "Assim que houver excedentes próximos, eles aparecem aqui na fila."
                  : "Gere matches nos seus excedentes para ver instituições interessadas."
              }
            />
          )}

          {!carregandoMatches && matchesData && matchesData.matches.length > 0 && (
            <div className="space-y-2">
              {matchesData.matches.map((match) => (
                <Link
                  key={match.id}
                  href={`/excedentes/${match.excedenteId}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-linha bg-creme-alto px-4 py-3.5 hover:border-lima/40 transition-colors"
                >
                  <div>
                    <p className="font-medium">
                      {match.excedente?.tipoAlimento ?? "Excedente"}
                    </p>
                    <p className="text-xs text-grafite-suave">
                      {ehInstituicao
                        ? match.excedente?.estabelecimento?.nome
                        : match.instituicao?.nome}
                    </p>
                  </div>
                  <SeloStatusMatch status={match.status} />
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
