"use client";

import { useState, FormEvent } from "react";
import { Entrada } from "@/components/ui/Campo";
import { Botao } from "@/components/ui/Botao";
import { useCriarWebhookAdmin, useAtualizarWebhookAdmin } from "@/lib/hooks/useWebhooksAdmin";
import type { EventoWebhook } from "@/types/domain";
import type { WebhookSubscription } from "@/types/domain";

const EVENTOS: { valor: EventoWebhook; texto: string }[] = [
  { valor: "EXCEDENTE_CRIADO", texto: "Excedente criado" },
  { valor: "MATCH_CRIADO", texto: "Match criado" },
  { valor: "MATCH_CONFIRMADO", texto: "Match confirmado" },
  { valor: "MATCH_CONCLUIDO", texto: "Match concluído" },
  { valor: "MATCH_CANCELADO", texto: "Match cancelado" },
  { valor: "MATCH_EXPIRADO", texto: "Match expirado" },
];

export function FormularioWebhook({
  webhook,
  aoSalvar,
  aoCriarComSegredo,
}: {
  webhook?: WebhookSubscription;
  aoSalvar: () => void;
  aoCriarComSegredo?: (segredo: string) => void;
}) {
  const criar = useCriarWebhookAdmin();
  const atualizar = useAtualizarWebhookAdmin();
  const carregando = webhook ? atualizar.carregando : criar.carregando;
  const erro = webhook ? atualizar.erro : criar.erro;

  const [nome, setNome] = useState(webhook?.nome ?? "");
  const [url, setUrl] = useState(webhook?.url ?? "");
  const [eventos, setEventos] = useState<EventoWebhook[]>(webhook?.eventos ?? []);
  const [ativo, setAtivo] = useState(webhook?.ativo ?? true);

  function alternarEvento(evento: EventoWebhook) {
    setEventos((atual) =>
      atual.includes(evento) ? atual.filter((e) => e !== evento) : [...atual, evento],
    );
  }

  async function aoEnviar(e: FormEvent) {
    e.preventDefault();
    if (webhook) {
      const resultado = await atualizar.executar(`/api/admin/webhooks/${webhook.id}`, {
        nome,
        url,
        eventos,
        ativo,
      });
      if (resultado) aoSalvar();
    } else {
      const resultado = await criar.executar("/api/admin/webhooks", { nome, url, eventos });
      if (resultado) {
        aoCriarComSegredo?.(resultado.webhook.segredo);
        aoSalvar();
      }
    }
  }

  return (
    <form onSubmit={aoEnviar} className="flex flex-col gap-4">
      <Entrada rotulo="Nome" id="nome-webhook" required value={nome} onChange={(e) => setNome(e.target.value)} />
      <Entrada
        rotulo="URL de destino"
        id="url-webhook"
        type="url"
        placeholder="https://sua-app.com/webhooks/recolhe"
        required
        value={url}
        onChange={(e) => setUrl(e.target.value)}
      />

      <div>
        <p className="text-sm font-medium text-grafite-suave mb-2">Eventos</p>
        <div className="flex flex-col gap-1.5">
          {EVENTOS.map((ev) => (
            <label key={ev.valor} className="flex items-center gap-2.5 text-sm text-grafite cursor-pointer">
              <input
                type="checkbox"
                checked={eventos.includes(ev.valor)}
                onChange={() => alternarEvento(ev.valor)}
                className="accent-lima h-4 w-4 rounded"
              />
              {ev.texto}
            </label>
          ))}
        </div>
      </div>

      {webhook && (
        <label className="flex items-center gap-2.5 text-sm text-grafite cursor-pointer">
          <input
            type="checkbox"
            checked={ativo}
            onChange={(e) => setAtivo(e.target.checked)}
            className="accent-lima h-4 w-4 rounded"
          />
          Webhook ativo
        </label>
      )}

      {erro && (
        <p className="text-sm text-vermelho bg-vermelho/10 border border-vermelho/30 rounded-lg px-3 py-2">
          {erro}
        </p>
      )}

      <Botao type="submit" carregando={carregando} disabled={eventos.length === 0} className="mt-1">
        {webhook ? "Salvar alterações" : "Criar webhook"}
      </Botao>
    </form>
  );
}
