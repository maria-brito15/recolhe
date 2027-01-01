"use client";

import { useState } from "react";
import { CabecalhoAdmin } from "@/components/admin/CabecalhoAdmin";
import { Paginacao } from "@/components/admin/Paginacao";
import { Tabela, TabelaCabecalho, TabelaCelula, TabelaLinha } from "@/components/admin/Tabela";
import { Aviso } from "@/components/ui/Aviso";
import { Selecao } from "@/components/ui/Campo";
import { Linhas } from "@/components/ui/Esqueleto";
import { EstadoVazio } from "@/components/ui/EstadoVazio";
import { useListarAcoesLog, useListarLogs } from "@/lib/hooks/useAdmin";

const TAMANHO = 30;

export default function AuditoriaPage() {
  const [acao, setAcao] = useState("");
  const [page, setPage] = useState(1);
  const acoes = useListarAcoesLog().data?.acoes ?? [];
  const { data, carregando, erro } = useListarLogs({ acao: acao || undefined, page, size: TAMANHO });

  return (
    <>
      <CabecalhoAdmin
        eyebrow="Auditoria"
        titulo="Quem fez o quê"
        descricao="Entradas, publicações, respostas a convites e mudanças feitas pela administração."
      />
      <div className="flex flex-col gap-6 px-4 py-8 sm:px-8">
        <div className="max-w-xs">
          <Selecao
            rotulo="Ação"
            id="acao"
            opcoes={[{ valor: "", texto: "Todas" }, ...acoes.map((a) => ({ valor: a, texto: a }))]}
            value={acao}
            onChange={(e) => {
              setAcao(e.target.value);
              setPage(1);
            }}
          />
        </div>

        {erro && <Aviso tom="erro">{erro}</Aviso>}
        {carregando && <Linhas quantidade={5} />}
        {data && data.logs.length === 0 && (
          <EstadoVazio titulo="Nenhum registro" texto="Não há registros para esta ação." />
        )}
        {data && data.logs.length > 0 && (
          <>
            <Tabela>
              <TabelaCabecalho colunas={["Quando", "Quem", "Ação", "Detalhes", "IP"]} />
              <tbody>
                {data.logs.map((log) => (
                  <TabelaLinha key={log.id}>
                    <TabelaCelula className="tipo-num whitespace-nowrap">
                      {new Date(log.criadoEm).toLocaleString("pt-BR", {
                        dateStyle: "short",
                        timeStyle: "short",
                      })}
                    </TabelaCelula>
                    <TabelaCelula className="whitespace-nowrap">{log.usuario?.nome ?? "Sistema"}</TabelaCelula>
                    <TabelaCelula className="font-medium whitespace-nowrap">{log.acao}</TabelaCelula>
                    <TabelaCelula className="min-w-64 font-mono text-xs break-all text-tinta-suave">
                      {log.detalhes ?? ""}
                    </TabelaCelula>
                    <TabelaCelula className="tipo-num whitespace-nowrap text-tinta-suave">{log.ip ?? ""}</TabelaCelula>
                  </TabelaLinha>
                ))}
              </tbody>
            </Tabela>
            <Paginacao pagina={page} totalPaginas={Math.ceil(data.total / TAMANHO)} aoMudar={setPage} />
          </>
        )}
      </div>
    </>
  );
}
