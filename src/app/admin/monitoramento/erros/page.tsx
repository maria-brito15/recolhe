"use client";

import { useState } from "react";
import { CabecalhoAdmin } from "@/components/admin/CabecalhoAdmin";
import { Tabela, TabelaCabecalho, TabelaLinha, TabelaCelula } from "@/components/admin/Tabela";
import { Paginacao } from "@/components/admin/Paginacao";
import { Selecao } from "@/components/ui/Campo";
import { Selo } from "@/components/ui/Selo";
import { Modal } from "@/components/ui/Modal";
import { Botao } from "@/components/ui/Botao";
import { EstadoVazio } from "@/components/ui/EstadoVazio";
import { GradeEsqueletos } from "@/components/ui/Esqueleto";
import { useListarErros, useAtualizarStatusErro } from "@/lib/hooks/useAdmin";
import type { FiltrosErros, ErroSistema, StatusErroSistema } from "@/types/admin";

const OPCOES_STATUS = [
  { valor: "", texto: "Todos os status" },
  { valor: "ABERTO", texto: "Aberto" },
  { valor: "RESOLVIDO", texto: "Resolvido" },
  { valor: "IGNORADO", texto: "Ignorado" },
];

const OPCOES_NIVEL = [
  { valor: "", texto: "Todos os níveis" },
  { valor: "WARN", texto: "Aviso" },
  { valor: "ERROR", texto: "Erro" },
  { valor: "FATAL", texto: "Fatal" },
];

const TOM_STATUS: Record<StatusErroSistema, "vermelho" | "lima" | "neutro"> = {
  ABERTO: "vermelho",
  RESOLVIDO: "lima",
  IGNORADO: "neutro",
};

const TOM_NIVEL: Record<string, "vermelho" | "ambar" | "neutro"> = {
  FATAL: "vermelho",
  ERROR: "ambar",
  WARN: "neutro",
};

function formatarDataHora(data: string) {
  return new Date(data).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function AdminMonitoramentoErrosPage() {
  const [filtros, setFiltros] = useState<FiltrosErros>({
    page: 1,
    size: 20,
    ordenarPor: "ultimaOcorrenciaEm",
    ordem: "desc",
  });
  const { data, carregando, executar: recarregar } = useListarErros(filtros);
  const { executar: atualizarStatus, carregando: atualizando } = useAtualizarStatusErro();
  const [erroSelecionado, setErroSelecionado] = useState<ErroSistema | null>(null);

  const total = data?.total ?? 0;
  const size = filtros.size ?? 20;
  const totalPaginas = Math.max(1, Math.ceil(total / size));

  async function mudarStatus(status: StatusErroSistema) {
    if (!erroSelecionado) return;
    await atualizarStatus(`/api/admin/monitoramento/erros/${erroSelecionado.id}`, { status });
    setErroSelecionado(null);
    recarregar();
  }

  return (
    <>
      <CabecalhoAdmin
        eyebrow="Monitoramento"
        titulo="Erros do sistema"
        descricao="Erros agrupados por assinatura, com contagem de ocorrências e status de tratamento."
      />

      <div className="px-8 py-8 flex flex-col gap-6">
        <div className="grid sm:grid-cols-2 gap-3 max-w-xl">
          <Selecao
            rotulo="Status"
            id="filtro-status-erro"
            opcoes={OPCOES_STATUS}
            value={filtros.status ?? ""}
            onChange={(e) =>
              setFiltros({ ...filtros, status: (e.target.value || undefined) as FiltrosErros["status"], page: 1 })
            }
          />
          <Selecao
            rotulo="Nível"
            id="filtro-nivel-erro"
            opcoes={OPCOES_NIVEL}
            value={filtros.nivel ?? ""}
            onChange={(e) =>
              setFiltros({ ...filtros, nivel: (e.target.value || undefined) as FiltrosErros["nivel"], page: 1 })
            }
          />
        </div>

        {carregando && <GradeEsqueletos quantidade={3} />}

        {!carregando && data && data.erros.length === 0 && (
          <EstadoVazio titulo="Nenhum erro registrado" texto="Tudo tranquilo por aqui — sem ocorrências com esses filtros." />
        )}

        {!carregando && data && data.erros.length > 0 && (
          <>
            <Tabela>
              <TabelaCabecalho colunas={["Nível", "Contexto", "Mensagem", "Ocorrências", "Última vez", "Status", ""]} />
              <tbody>
                {data.erros.map((erro) => (
                  <TabelaLinha key={erro.id} aoClicar={() => setErroSelecionado(erro)}>
                    <TabelaCelula>
                      <Selo tom={TOM_NIVEL[erro.nivel] ?? "neutro"}>{erro.nivel}</Selo>
                    </TabelaCelula>
                    <TabelaCelula className="text-grafite-suave whitespace-nowrap">{erro.contexto}</TabelaCelula>
                    <TabelaCelula className="text-grafite max-w-sm truncate">{erro.mensagem}</TabelaCelula>
                    <TabelaCelula className="tipo-num text-grafite">{erro.ocorrencias}</TabelaCelula>
                    <TabelaCelula className="tipo-num text-xs text-grafite-suave/80 whitespace-nowrap">
                      {formatarDataHora(erro.ultimaOcorrenciaEm)}
                    </TabelaCelula>
                    <TabelaCelula>
                      <Selo tom={TOM_STATUS[erro.status]}>{erro.status}</Selo>
                    </TabelaCelula>
                    <TabelaCelula>
                      <span className="text-xs text-lima-alta">Ver</span>
                    </TabelaCelula>
                  </TabelaLinha>
                ))}
              </tbody>
            </Tabela>

            <Paginacao
              pagina={filtros.page ?? 1}
              totalPaginas={totalPaginas}
              aoMudar={(p) => setFiltros({ ...filtros, page: p })}
            />
          </>
        )}
      </div>

      <Modal
        aberto={!!erroSelecionado}
        aoFechar={() => setErroSelecionado(null)}
        titulo={erroSelecionado?.contexto ?? "Erro"}
      >
        {erroSelecionado && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <Selo tom={TOM_NIVEL[erroSelecionado.nivel] ?? "neutro"}>{erroSelecionado.nivel}</Selo>
              <Selo tom={TOM_STATUS[erroSelecionado.status]}>{erroSelecionado.status}</Selo>
              <span className="tipo-num text-xs text-grafite-suave">
                {erroSelecionado.ocorrencias} ocorrências
              </span>
            </div>
            <p className="text-sm text-grafite">{erroSelecionado.mensagem}</p>
            {erroSelecionado.stack && (
              <pre className="text-xs text-grafite-suave/80 bg-creme rounded-lg p-3 overflow-x-auto max-h-48 whitespace-pre-wrap">
                {erroSelecionado.stack}
              </pre>
            )}
            <div className="text-xs text-grafite-suave/70 flex justify-between">
              <span>Primeira: {formatarDataHora(erroSelecionado.primeiraOcorrenciaEm)}</span>
              <span>Última: {formatarDataHora(erroSelecionado.ultimaOcorrenciaEm)}</span>
            </div>
            <div className="flex gap-2 pt-2 border-t border-linha">
              <Botao
                tamanho="sm"
                carregando={atualizando}
                disabled={erroSelecionado.status === "RESOLVIDO"}
                onClick={() => mudarStatus("RESOLVIDO")}
              >
                Marcar resolvido
              </Botao>
              <Botao
                tamanho="sm"
                variante="secundario"
                carregando={atualizando}
                disabled={erroSelecionado.status === "IGNORADO"}
                onClick={() => mudarStatus("IGNORADO")}
              >
                Ignorar
              </Botao>
              <Botao
                tamanho="sm"
                variante="fantasma"
                carregando={atualizando}
                disabled={erroSelecionado.status === "ABERTO"}
                onClick={() => mudarStatus("ABERTO")}
              >
                Reabrir
              </Botao>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
