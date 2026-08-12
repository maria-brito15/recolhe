"use client";

import { useState, useEffect, FormEvent } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  usePreferenciaNotificacao,
  useAtualizarPreferenciaNotificacao,
} from "@/lib/hooks/useNotificacoes";
import { Botao } from "@/components/ui/Botao";
import { Cartao } from "@/components/ui/Cartao";
import { EstadoVazio } from "@/components/ui/EstadoVazio";
import type { EventoWebhook } from "@/types/domain";

const EVENTOS: { valor: EventoWebhook; texto: string; descricao: string }[] = [
  {
    valor: "EXCEDENTE_CRIADO",
    texto: "Novo excedente próximo",
    descricao: "Quando um excedente compatível é cadastrado perto de você.",
  },
  {
    valor: "MATCH_CRIADO",
    texto: "Novo match na fila",
    descricao: "Quando você entra na fila de um excedente.",
  },
  {
    valor: "MATCH_CONFIRMADO",
    texto: "Match confirmado",
    descricao: "Quando uma reserva é confirmada.",
  },
  {
    valor: "MATCH_CONCLUIDO",
    texto: "Doação concluída",
    descricao: "Quando uma coleta é marcada como concluída.",
  },
  {
    valor: "MATCH_CANCELADO",
    texto: "Match cancelado",
    descricao: "Quando uma reserva é cancelada.",
  },
  {
    valor: "MATCH_EXPIRADO",
    texto: "Match expirado",
    descricao: "Quando o prazo de retirada expira.",
  },
];

export default function PreferenciasPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const { data, carregando: carregandoBusca } = usePreferenciaNotificacao();
  const { executar, carregando, erro, data: salvo } = useAtualizarPreferenciaNotificacao();

  const [eventos, setEventos] = useState<EventoWebhook[]>([]);

  useEffect(() => {
    if (data?.preferencia) setEventos(data.preferencia.eventos);
  }, [data]);

  function alternar(evento: EventoWebhook) {
    setEventos((atual) =>
      atual.includes(evento) ? atual.filter((e) => e !== evento) : [...atual, evento],
    );
  }

  async function aoEnviar(e: FormEvent) {
    e.preventDefault();
    await executar("/api/usuario/preferencia-notificacao", { eventos });
  }

  if (status === "loading" || carregandoBusca) {
    return (
      <div className="mx-auto max-w-xl px-6 py-16 w-full">
        <div className="h-64 bg-creme-alto-2 rounded-2xl animate-pulse" />
      </div>
    );
  }

  if (!session?.user) {
    return (
      <div className="mx-auto max-w-md px-6 py-24 w-full">
        <EstadoVazio
          titulo="Você precisa entrar"
          texto="Faça login para gerenciar suas notificações."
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
    <div className="mx-auto max-w-xl px-6 py-16 w-full flex-1">
      <span className="text-xs uppercase tracking-widest text-lima-alta">Notificações</span>
      <h1 className="mt-2 font-display text-3xl tracking-tight">Preferências de email</h1>
      <p className="mt-2 text-grafite-suave">
        Escolha quais eventos você quer receber por email.
      </p>

      <Cartao className="p-6 sm:p-8 mt-8">
        <form onSubmit={aoEnviar} className="flex flex-col gap-5">
          {EVENTOS.map((ev) => (
            <label
              key={ev.valor}
              className="flex items-start gap-3 cursor-pointer rounded-lg p-3 -m-3 hover:bg-creme-alto-2 transition-colors"
            >
              <input
                type="checkbox"
                checked={eventos.includes(ev.valor)}
                onChange={() => alternar(ev.valor)}
                className="accent-lima h-4 w-4 rounded mt-0.5"
              />
              <span>
                <span className="block text-sm font-medium text-grafite">{ev.texto}</span>
                <span className="block text-xs text-grafite-suave">{ev.descricao}</span>
              </span>
            </label>
          ))}

          {erro && (
            <p className="text-sm text-vermelho bg-vermelho/10 border border-vermelho/30 rounded-lg px-3 py-2">
              {erro}
            </p>
          )}
          {salvo && (
            <p className="text-sm text-lima-alta bg-lima/10 border border-lima/30 rounded-lg px-3 py-2">
              Preferências salvas.
            </p>
          )}

          <div className="flex gap-3 mt-1">
            <Botao type="submit" carregando={carregando}>
              Salvar preferências
            </Botao>
            <Botao type="button" variante="fantasma" onClick={() => router.push("/dashboard")}>
              Voltar ao painel
            </Botao>
          </div>
        </form>
      </Cartao>
    </div>
  );
}
