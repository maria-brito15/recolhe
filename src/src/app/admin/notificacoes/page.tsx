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
import {
  useListarNotificacoesEmailAdmin,
  useReenviarNotificacaoEmailAdmin,
} from "@/lib/hooks/useNotificacoes";
import type { FiltrosNotificacoesEmail } from "@/types/api";
import type { NotificacaoEmail } from "@/types/domain";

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

export default function AdminNotificacoesPage() {
  const [filtros, setFiltros] = useState<FiltrosNotificacoesEmail>({ page: 1, size: 20 });
  const { data, carregando, executar: recarregar } = useListarNotificacoesEmailAdmin(filtros);
  const { executar: reenviar, carregando: reenviando } = useReenviarNotificacaoEmailAdmin();
  const [selecionada, setSelecionada] = useState<NotificacaoEmail | null>(null);

  const total = data?.total ?? 0;
  const size = filtros.size ?? 20;
  const totalPaginas = Math.max(1, Math.ceil(total / size));

  async function aoReenviar() {
    if (!selecionada) return;
    await reenviar(`/api/admin/notificacoes-email/${selecionada.id}/reenviar`, undefined);
    setSelecionada(null);
    recarregar();
  }

  return (
    <>
      <CabecalhoAdmin
        eyebrow="Administração"
        titulo="Notificações por email"
        descricao="Histórico de emails disparados pela plataforma, com status de entrega."
      />

      <div className="px-8 py-8 flex flex-col gap-6">
        <div className="grid sm:grid-cols-2 gap-3 max-w-xl">
          <Selecao
            rotulo="Status"
            id="filtro-status-notif"
            opcoes={[
              { valor: "", texto: "Todos" },
              { valor: "SUCESSO", texto: "Sucesso" },
              { valor: "FALHA", texto: "Falha" },
              { valor: "PENDENTE", texto: "Pendente" },
            ]}
            value={filtros.status ?? ""}
            onChange={(e) =>
              setFiltros({
                ...filtros,
                status: (e.target.value || undefined) as FiltrosNotificacoesEmail["status"],
                page: 1,
              })
            }
          />
        </div>

        {carregando && <GradeEsqueletos quantidade={3} />}

        {!carregando && data && data.notificacoes.length === 0 && (
          <EstadoVazio titulo="Nenhuma notificação enviada" texto="Emails disparados pela plataforma aparecerão aqui." />
        )}

        {!carregando && data && data.notificacoes.length > 0 && (
          <>
            <Tabela>
              <TabelaCabecalho colunas={["Destinatário", "Assunto", "Evento", "Status", "Quando", ""]} />
              <tbody>
                {data.notificacoes.map((notif) => (
                  <TabelaLinha key={notif.id} aoClicar={() => setSelecionada(notif)}>
                    <TabelaCelula className="text-grafite">{notif.destinatarioEmail}</TabelaCelula>
                    <TabelaCelula className="text-grafite-suave max-w-[220px] truncate">
                      {notif.assunto}
                    </TabelaCelula>
                    <TabelaCelula className="text-xs text-grafite-suave">{notif.evento}</TabelaCelula>
                    <TabelaCelula>
                      <Selo tom={TOM_STATUS[notif.status] ?? "neutro"}>{notif.status}</Selo>
                    </TabelaCelula>
                    <TabelaCelula className="tipo-num text-xs text-grafite-suave/80 whitespace-nowrap">
                      {formatarDataHora(notif.criadoEm)}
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
        aberto={!!selecionada}
        aoFechar={() => setSelecionada(null)}
        titulo={selecionada?.assunto ?? "Notificação"}
      >
        {selecionada && (
          <div className="flex flex-col gap-3 text-sm">
            <div className="flex items-center gap-2">
              <Selo tom={TOM_STATUS[selecionada.status] ?? "neutro"}>{selecionada.status}</Selo>
              <span className="tipo-num text-xs text-grafite-suave">
                {selecionada.tentativas} tentativa(s)
              </span>
            </div>
            <p className="text-grafite-suave">
              Para: <span className="text-grafite">{selecionada.destinatarioEmail}</span>
            </p>
            {selecionada.erro && (
              <div>
                <p className="text-xs uppercase text-vermelho/80 mb-1">Erro</p>
                <p className="text-xs text-vermelho">{selecionada.erro}</p>
              </div>
            )}
            {selecionada.status === "FALHA" && (
              <Botao tamanho="sm" carregando={reenviando} onClick={aoReenviar} className="self-start mt-1">
                Reenviar
              </Botao>
            )}
          </div>
        )}
      </Modal>
    </>
  );
}
