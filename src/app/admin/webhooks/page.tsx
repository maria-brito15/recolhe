"use client";

import { useState } from "react";
import { CabecalhoAdmin } from "@/components/admin/CabecalhoAdmin";
import { Tabela, TabelaCabecalho, TabelaLinha, TabelaCelula } from "@/components/admin/Tabela";
import { Botao } from "@/components/ui/Botao";
import { Selo } from "@/components/ui/Selo";
import { Modal } from "@/components/ui/Modal";
import { EstadoVazio } from "@/components/ui/EstadoVazio";
import { GradeEsqueletos } from "@/components/ui/Esqueleto";
import { FormularioWebhook } from "@/components/admin/FormularioWebhook";
import {
  useListarWebhooksAdmin,
  useDeletarWebhookAdmin,
  useTestarWebhookAdmin,
} from "@/lib/hooks/useWebhooksAdmin";
import type { WebhookSubscription } from "@/types/domain";
import Link from "next/link";

function formatarData(data: Date | string) {
  return new Date(data).toLocaleDateString("pt-BR");
}

export default function AdminWebhooksPage() {
  const { data, carregando, executar: recarregar } = useListarWebhooksAdmin();
  const { executar: deletar, carregando: deletando } = useDeletarWebhookAdmin();
  const { executar: testar, carregando: testando } = useTestarWebhookAdmin();

  const [modalCriar, setModalCriar] = useState(false);
  const [editando, setEditando] = useState<WebhookSubscription | null>(null);
  const [excluindo, setExcluindo] = useState<WebhookSubscription | null>(null);
  const [segredoNovo, setSegredoNovo] = useState<{ nome: string; segredo: string } | null>(null);
  const [resultadoTeste, setResultadoTeste] = useState<{ nome: string; ok: boolean; mensagem: string } | null>(
    null,
  );

  async function confirmarExclusao() {
    if (!excluindo) return;
    await deletar(`/api/admin/webhooks/${excluindo.id}`);
    setExcluindo(null);
    recarregar();
  }

  async function testarWebhook(webhook: WebhookSubscription) {
    const resultado = await testar(`/api/admin/webhooks/${webhook.id}/testar`, undefined);
    if (resultado) {
      const ok = resultado.entrega.status === "SUCESSO";
      setResultadoTeste({
        nome: webhook.nome,
        ok,
        mensagem: ok
          ? `Entregue com sucesso${resultado.entrega.statusHttp ? ` (HTTP ${resultado.entrega.statusHttp})` : ""}.`
          : resultado.entrega.erro ?? "Falha ao entregar o teste.",
      });
    }
  }

  return (
    <>
      <CabecalhoAdmin
        eyebrow="Administração"
        titulo="Webhooks"
        descricao="Endpoints externos notificados quando eventos da rede acontecem."
        acao={<Botao onClick={() => setModalCriar(true)}>+ Novo webhook</Botao>}
      />

      <div className="px-8 py-8 flex flex-col gap-6">
        {segredoNovo && (
          <div className="rounded-xl border border-ambar/40 bg-ambar/10 p-4">
            <p className="text-sm text-ambar-alta font-medium mb-1">
              Segredo do webhook &ldquo;{segredoNovo.nome}&rdquo; — copie agora
            </p>
            <p className="text-xs text-grafite-suave mb-2">
              Por segurança, ele não será mostrado novamente. Use-o para validar a assinatura das entregas.
            </p>
            <div className="flex items-center gap-2">
              <code className="flex-1 text-xs font-mono bg-creme px-3 py-2 rounded-lg overflow-x-auto text-grafite">
                {segredoNovo.segredo}
              </code>
              <Botao
                tamanho="sm"
                variante="secundario"
                onClick={() => navigator.clipboard.writeText(segredoNovo.segredo)}
              >
                Copiar
              </Botao>
              <Botao tamanho="sm" variante="fantasma" onClick={() => setSegredoNovo(null)}>
                Fechar
              </Botao>
            </div>
          </div>
        )}

        {resultadoTeste && (
          <div
            className={`rounded-xl border p-4 text-sm ${
              resultadoTeste.ok
                ? "border-lima/40 bg-lima/10 text-lima-alta"
                : "border-vermelho/40 bg-vermelho/10 text-vermelho"
            }`}
          >
            Teste de &ldquo;{resultadoTeste.nome}&rdquo;: {resultadoTeste.mensagem}
            <button
              onClick={() => setResultadoTeste(null)}
              className="ml-3 underline underline-offset-2"
            >
              fechar
            </button>
          </div>
        )}

        {carregando && <GradeEsqueletos quantidade={3} />}

        {!carregando && data && data.webhooks.length === 0 && (
          <EstadoVazio
            titulo="Nenhum webhook cadastrado"
            texto="Crie um webhook para receber notificações em tempo real de eventos da rede."
          />
        )}

        {!carregando && data && data.webhooks.length > 0 && (
          <Tabela>
            <TabelaCabecalho colunas={["Nome", "URL", "Eventos", "Status", "Criado em", ""]} />
            <tbody>
              {data.webhooks.map((wh) => (
                <TabelaLinha key={wh.id}>
                  <TabelaCelula className="font-medium text-grafite">{wh.nome}</TabelaCelula>
                  <TabelaCelula className="text-xs font-mono text-grafite-suave max-w-[220px] truncate">
                    {wh.url}
                  </TabelaCelula>
                  <TabelaCelula className="text-xs text-grafite-suave">{wh.eventos.length} eventos</TabelaCelula>
                  <TabelaCelula>
                    <Selo tom={wh.ativo ? "lima" : "neutro"} ponto={wh.ativo}>
                      {wh.ativo ? "Ativo" : "Inativo"}
                    </Selo>
                  </TabelaCelula>
                  <TabelaCelula className="tipo-num text-xs text-grafite-suave/80">
                    {formatarData(wh.criadoEm)}
                  </TabelaCelula>
                  <TabelaCelula>
                    <div className="flex items-center gap-3 justify-end whitespace-nowrap">
                      <Link href={`/admin/webhooks/${wh.id}`} className="text-xs text-lima-alta hover:underline">
                        Entregas
                      </Link>
                      <button
                        onClick={() => testarWebhook(wh)}
                        disabled={testando}
                        className="text-xs text-grafite-suave hover:text-grafite disabled:opacity-50"
                      >
                        Testar
                      </button>
                      <button
                        onClick={() => setEditando(wh)}
                        className="text-xs text-grafite-suave hover:text-grafite"
                      >
                        Editar
                      </button>
                      <button
                        onClick={() => setExcluindo(wh)}
                        className="text-xs text-vermelho hover:underline"
                      >
                        Excluir
                      </button>
                    </div>
                  </TabelaCelula>
                </TabelaLinha>
              ))}
            </tbody>
          </Tabela>
        )}
      </div>

      <Modal aberto={modalCriar} aoFechar={() => setModalCriar(false)} titulo="Novo webhook">
        <FormularioWebhook
          aoCriarComSegredo={(segredo) => setSegredoNovo({ nome: "novo webhook", segredo })}
          aoSalvar={() => {
            setModalCriar(false);
            recarregar();
          }}
        />
      </Modal>

      <Modal aberto={!!editando} aoFechar={() => setEditando(null)} titulo={`Editar ${editando?.nome ?? ""}`}>
        {editando && (
          <FormularioWebhook
            webhook={editando}
            aoSalvar={() => {
              setEditando(null);
              recarregar();
            }}
          />
        )}
      </Modal>

      <Modal aberto={!!excluindo} aoFechar={() => setExcluindo(null)} titulo="Excluir webhook">
        <p className="text-sm text-grafite-suave">
          Tem certeza que deseja excluir <strong className="text-grafite">{excluindo?.nome}</strong>? As entregas
          futuras deste webhook serão interrompidas.
        </p>
        <div className="flex gap-3 mt-5">
          <Botao variante="perigo" carregando={deletando} onClick={confirmarExclusao}>
            Excluir
          </Botao>
          <Botao variante="fantasma" onClick={() => setExcluindo(null)}>
            Cancelar
          </Botao>
        </div>
      </Modal>
    </>
  );
}
