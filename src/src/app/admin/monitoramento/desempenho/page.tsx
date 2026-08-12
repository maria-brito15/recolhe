"use client";

import { useState } from "react";
import { CabecalhoAdmin } from "@/components/admin/CabecalhoAdmin";
import { Tabela, TabelaCabecalho, TabelaLinha, TabelaCelula } from "@/components/admin/Tabela";
import { Entrada } from "@/components/ui/Campo";
import { Selo } from "@/components/ui/Selo";
import { EstadoVazio } from "@/components/ui/EstadoVazio";
import { GradeEsqueletos } from "@/components/ui/Esqueleto";
import { useDesempenho } from "@/lib/hooks/useAdmin";
import type { FiltrosDesempenho } from "@/types/admin";

function tomTaxaErro(taxa: number): "lima" | "ambar" | "vermelho" {
  if (taxa >= 0.05) return "vermelho";
  if (taxa >= 0.01) return "ambar";
  return "lima";
}

export default function AdminDesempenhoPage() {
  const [filtros, setFiltros] = useState<FiltrosDesempenho>({});
  const { data, carregando } = useDesempenho(filtros);

  const resumo = data?.resumo ?? [];
  const totalRequisicoes = resumo.reduce((acc, r) => acc + r.totalRequisicoes, 0);
  const totalErros = resumo.reduce((acc, r) => acc + r.totalErros, 0);

  return (
    <>
      <CabecalhoAdmin
        eyebrow="Monitoramento"
        titulo="Desempenho de rotas"
        descricao="Latência e taxa de erro agregadas por rota e método, em janelas horárias."
      />

      <div className="px-8 py-8 flex flex-col gap-6">
        <div className="grid sm:grid-cols-2 gap-3 max-w-xl">
          <Entrada
            rotulo="Filtrar por rota"
            id="filtro-rota"
            placeholder="/api/excedentes"
            value={filtros.rota ?? ""}
            onChange={(e) => setFiltros({ ...filtros, rota: e.target.value || undefined })}
          />
          <Entrada
            rotulo="Filtrar por método"
            id="filtro-metodo"
            placeholder="GET, POST..."
            value={filtros.metodo ?? ""}
            onChange={(e) => setFiltros({ ...filtros, metodo: e.target.value || undefined })}
          />
        </div>

        {!carregando && resumo.length > 0 && (
          <div className="flex gap-8 text-sm text-grafite-suave">
            <span>
              <span className="tipo-num text-grafite text-lg mr-1.5">
                {totalRequisicoes.toLocaleString("pt-BR")}
              </span>
              requisições
            </span>
            <span>
              <span className="tipo-num text-grafite text-lg mr-1.5">{totalErros.toLocaleString("pt-BR")}</span>
              erros
            </span>
          </div>
        )}

        {carregando && <GradeEsqueletos quantidade={3} />}

        {!carregando && resumo.length === 0 && (
          <EstadoVazio
            titulo="Sem dados de desempenho"
            texto="Ainda não há métricas coletadas para esses filtros."
          />
        )}

        {!carregando && resumo.length > 0 && (
          <Tabela>
            <TabelaCabecalho
              colunas={["Rota", "Método", "Requisições", "Erros", "Taxa de erro", "Latência média", "Latência máx."]}
            />
            <tbody>
              {resumo.map((r) => (
                <TabelaLinha key={`${r.rota}::${r.metodo}`}>
                  <TabelaCelula className="text-grafite font-mono text-xs">{r.rota}</TabelaCelula>
                  <TabelaCelula className="tipo-num text-xs text-grafite-suave">{r.metodo}</TabelaCelula>
                  <TabelaCelula className="tipo-num text-grafite">
                    {r.totalRequisicoes.toLocaleString("pt-BR")}
                  </TabelaCelula>
                  <TabelaCelula className="tipo-num text-grafite-suave">{r.totalErros}</TabelaCelula>
                  <TabelaCelula>
                    <Selo tom={tomTaxaErro(r.taxaErro)}>{(r.taxaErro * 100).toFixed(2)}%</Selo>
                  </TabelaCelula>
                  <TabelaCelula className="tipo-num text-grafite-suave">
                    {r.duracaoMediaMs.toFixed(0)} ms
                  </TabelaCelula>
                  <TabelaCelula className="tipo-num text-grafite-suave">
                    {r.duracaoMaximaMs.toFixed(0)} ms
                  </TabelaCelula>
                </TabelaLinha>
              ))}
            </tbody>
          </Tabela>
        )}
      </div>
    </>
  );
}
