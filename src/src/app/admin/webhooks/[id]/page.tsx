"use client";

import { use, useState } from "react";
import Link from "next/link";
import { CabecalhoAdmin } from "@/components/admin/CabecalhoAdmin";
import { Tabela, TabelaCabecalho, TabelaLinha, TabelaCelula } from "@/components/admin/Tabela";
import { Paginacao } from "@/components/admin/Paginacao";
import { Selo } from "@/components/ui/Selo";
import { Selecao } from "@/components/ui/Campo";
import { Modal } from "@/components/ui/Modal";
import { EstadoVazio } from "@/components/ui/EstadoVazio";
import { GradeEsqueletos } from "@/components/ui/Esqueleto";
import { useBuscarWebhookAdmin, useListarEntregasWebhookAdmin } from "@/lib/hooks/useWebhooksAdmin";
import type { FiltrosEntregasWebhook } from "@/types/api";
import type { WebhookEntrega } from "@/types/domain";

const TOM_STATUS: Record<string, "lima" | "vermelho" | "ambar"> = {
  SUCESSO: "lima",
  FALHA: "vermelho",
  PENDENTE: "ambar",
};

function formatarDataHora(data: Date | string) {
  return new Date(data).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function DetalheWebhookPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: webhookData, carregando: carregandoWebhook } = useBuscarWebhookAdmin(id);
  const [filtros, setFiltros] = useState<FiltrosEntregasWebhook>({ page: 1, size: 20 });
  const { data, carregando } = useListarEntregasWebhookAdmin(id, filtros);
  const [entregaSelecionada, setEntregaSelecionada] = useState<WebhookEntrega | null>(null);

  const total = data?.total ?? 0;
  const size = filtros.size ?? 20;
  const totalPaginas = Math.max(1, Math.ceil(total / size));

  if (carregandoWebhook || !webhookData) {
    return (
      <div className="px-8 py-10">
        <GradeEsqueletos quantidade={3} />
      </div>
    );
  }

  const webhook = webhookData.webhook;

  return (
    <>
      <CabecalhoAdmin
        eyebrow={
          <Link href="/admin/webhooks" className="hover:underline">
            ← Webhooks
          </Link>
        }
        titulo={webhook.nome}
        descricao={webhook.url}
      />

      <div className="px-8 py-8 flex flex-col gap-6">
        <div className="grid sm:grid-cols-2 gap-3 max-w-lg">
          <Selecao
            rotulo="Status"
            id="filtro-status-entrega"
            opcoes={[
              { valor: "", texto: "Todos" },
              { valor: "SUCESSO", texto: "Sucesso" },
              { valor: "FALHA", texto: "Falha" },
              { valor: "PENDENTE", texto: "Pendente" },
            ]}
            value={filtros.status ?? ""}
            onChange={(e) =>
              setFiltros({ ...filtros, status: (e.target.value || undefined) as FiltrosEntregasWebhook["status"], page: 1 })
            }
          />
        </div>

        {carregando && <GradeEsqueletos quantidade={3} />}

        {!carregando && data && data.entregas.length === 0 && (
          <EstadoVazio titulo="Nenhuma entrega ainda" texto="As tentativas de envio deste webhook aparecerão aqui." />
        )}

        {!carregando && data && data.entregas.length > 0 && (
          <>
            <Tabela>
              <TabelaCabecalho colunas={["Evento", "Status", "Tentativas", "HTTP", "Quando", ""]} />
              <tbody>
                {data.entregas.map((entrega) => (
                  <TabelaLinha key={entrega.id} aoClicar={() => setEntregaSelecionada(entrega)}>
                    <TabelaCelula className="text-grafite font-medium">{entrega.evento}</TabelaCelula>
                    <TabelaCelula>
                      <Selo tom={TOM_STATUS[entrega.status] ?? "neutro"}>{entrega.status}</Selo>
                    </TabelaCelula>
                    <TabelaCelula className="tipo-num text-grafite-suave">{entrega.tentativas}</TabelaCelula>
                    <TabelaCelula className="tipo-num text-grafite-suave">
                      {entrega.statusHttp ?? "—"}
                    </TabelaCelula>
                    <TabelaCelula className="tipo-num text-xs text-grafite-suave/80 whitespace-nowrap">
                      {formatarDataHora(entrega.criadoEm)}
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
        aberto={!!entregaSelecionada}
        aoFechar={() => setEntregaSelecionada(null)}
        titulo={`Entrega · ${entregaSelecionada?.evento ?? ""}`}
      >
        {entregaSelecionada && (
          <div className="flex flex-col gap-3 text-sm">
            <div className="flex items-center gap-2">
              <Selo tom={TOM_STATUS[entregaSelecionada.status] ?? "neutro"}>{entregaSelecionada.status}</Selo>
              {entregaSelecionada.statusHttp && (
                <span className="tipo-num text-xs text-grafite-suave">HTTP {entregaSelecionada.statusHttp}</span>
              )}
            </div>
            <div>
              <p className="text-xs uppercase text-grafite-suave/70 mb-1">Payload</p>
              <pre className="text-xs bg-creme rounded-lg p-3 overflow-x-auto max-h-40 text-grafite-suave whitespace-pre-wrap">
                {entregaSelecionada.payload}
              </pre>
            </div>
            {entregaSelecionada.erro && (
              <div>
                <p className="text-xs uppercase text-vermelho/80 mb-1">Erro</p>
                <p className="text-xs text-vermelho">{entregaSelecionada.erro}</p>
              </div>
            )}
            {entregaSelecionada.respostaCorpo && (
              <div>
                <p className="text-xs uppercase text-grafite-suave/70 mb-1">Resposta</p>
                <pre className="text-xs bg-creme rounded-lg p-3 overflow-x-auto max-h-32 text-grafite-suave whitespace-pre-wrap">
                  {entregaSelecionada.respostaCorpo}
                </pre>
              </div>
            )}
          </div>
        )}
      </Modal>
    </>
  );
}
