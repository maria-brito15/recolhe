"use client";

import Link from "next/link";
import { useDashboardAdmin } from "@/lib/hooks/useAdmin";
import { CabecalhoAdmin } from "@/components/admin/CabecalhoAdmin";
import { GraficoSerie } from "@/components/admin/GraficoSerie";
import { Cartao } from "@/components/ui/Cartao";
import { Estatistica } from "@/components/dashboard/Estatistica";
import { GradeEsqueletos } from "@/components/ui/Esqueleto";

const ROTULO_ROLE: Record<string, string> = {
  ADMIN: "Administradores",
  ESTABELECIMENTO: "Estabelecimentos",
  INSTITUICAO: "Instituições",
};

function formatarDataHora(data: string) {
  return new Date(data).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function AdminVisaoGeralPage() {
  const { data, carregando } = useDashboardAdmin();

  if (carregando || !data) {
    return (
      <div className="px-8 py-10">
        <GradeEsqueletos quantidade={4} />
      </div>
    );
  }

  const { metricas, logsRecentes } = data;

  return (
    <>
      <CabecalhoAdmin
        eyebrow="Painel administrativo"
        titulo="Visão geral da rede"
        descricao="Métricas consolidadas de estabelecimentos, instituições e doações."
      />

      <div className="px-8 py-8 flex flex-col gap-8">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 p-6 rounded-2xl border border-linha bg-creme-alto">
          <Estatistica valor={metricas.totalUsuarios.toLocaleString("pt-BR")} rotulo="Usuários" />
          <Estatistica
            valor={metricas.totalExcedentes.toLocaleString("pt-BR")}
            rotulo="Excedentes cadastrados"
          />
          <Estatistica
            valor={metricas.totalMatchesConcluidos.toLocaleString("pt-BR")}
            rotulo="Doações concluídas"
            tom="lima"
          />
          <Estatistica
            valor={metricas.totalKgRecuperados.toLocaleString("pt-BR")}
            sufixo="kg"
            rotulo="Recuperados"
            tom="ambar"
          />
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <Cartao className="p-6 lg:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg">Kg recuperados por dia (30d)</h2>
              <span className="text-xs text-grafite-suave">
                +{metricas.novosExcedentes7d} excedentes na semana
              </span>
            </div>
            <GraficoSerie dados={metricas.serieKgPorDia} />
          </Cartao>

          <Cartao className="p-6">
            <h2 className="font-display text-lg mb-4">Usuários por papel</h2>
            <div className="flex flex-col gap-3">
              {Object.entries(metricas.usuariosPorRole).map(([role, qtd]) => (
                <div key={role} className="flex items-center justify-between text-sm">
                  <span className="text-grafite-suave">{ROTULO_ROLE[role] ?? role}</span>
                  <span className="tipo-num text-grafite font-medium">{qtd}</span>
                </div>
              ))}
              <div className="pt-3 mt-1 border-t border-linha flex items-center justify-between text-sm">
                <span className="text-grafite-suave">Novos usuários (7d)</span>
                <span className="tipo-num text-lima-alta font-medium">
                  +{metricas.novosUsuarios7d}
                </span>
              </div>
            </div>
          </Cartao>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <Cartao className="p-6">
            <h2 className="font-display text-lg mb-4">Estabelecimentos que mais ofertam</h2>
            {metricas.topEstabelecimentos.length === 0 ? (
              <p className="text-sm text-grafite-suave">Sem dados ainda.</p>
            ) : (
              <ul className="flex flex-col gap-2.5">
                {metricas.topEstabelecimentos.map((e, i) => (
                  <li key={e.estabelecimentoId} className="flex items-center justify-between text-sm">
                    <span className="text-grafite-suave">
                      <span className="tipo-num text-grafite-suave/60 mr-2">{i + 1}</span>
                      {e.nome}
                    </span>
                    <span className="tipo-num text-lima-alta">{e.totalKgOfertado.toFixed(0)} kg</span>
                  </li>
                ))}
              </ul>
            )}
          </Cartao>

          <Cartao className="p-6">
            <h2 className="font-display text-lg mb-4">Instituições que mais recebem</h2>
            {metricas.topInstituicoes.length === 0 ? (
              <p className="text-sm text-grafite-suave">Sem dados ainda.</p>
            ) : (
              <ul className="flex flex-col gap-2.5">
                {metricas.topInstituicoes.map((inst, i) => (
                  <li key={inst.instituicaoId} className="flex items-center justify-between text-sm">
                    <span className="text-grafite-suave">
                      <span className="tipo-num text-grafite-suave/60 mr-2">{i + 1}</span>
                      {inst.nome}
                    </span>
                    <span className="tipo-num text-ambar-alta">
                      {inst.totalMatchesConcluidos} doações
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Cartao>
        </div>

        <Cartao className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg">Atividade recente</h2>
            <Link href="/admin/logs" className="text-xs text-lima-alta hover:underline">
              Ver trilha completa
            </Link>
          </div>
          {logsRecentes.length === 0 ? (
            <p className="text-sm text-grafite-suave">Nenhuma ação registrada ainda.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-linha">
              {logsRecentes.map((log) => (
                <li key={log.id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                  <div className="min-w-0">
                    <span className="text-grafite">{log.acao}</span>
                    {log.usuario && (
                      <span className="text-grafite-suave"> · {log.usuario.nome}</span>
                    )}
                  </div>
                  <span className="tipo-num text-xs text-grafite-suave/70 shrink-0">
                    {formatarDataHora(log.criadoEm)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Cartao>
      </div>
    </>
  );
}
