"use client";

import { useState, FormEvent } from "react";
import { useSession } from "next-auth/react";
import { Aviso } from "@/components/ui/Aviso";
import { Botao } from "@/components/ui/Botao";
import { Linhas } from "@/components/ui/Esqueleto";
import { Pagina } from "@/components/ui/Pagina";
import { PrecisaEntrar } from "@/components/ui/PrecisaEntrar";
import { useAtualizarPreferenciaNotificacao, usePreferenciaNotificacao } from "@/lib/hooks/useNotificacoes";
import type { EventoWebhook } from "@/types/domain";

interface Opcao {
  valor: EventoWebhook;
  texto: string;
  descricao: string;
}

// Cada perfil só vê os avisos que o sistema de fato manda para ele.
const PARA_DOADOR: Opcao[] = [
  {
    valor: "MATCH_CONFIRMADO",
    texto: "Retirada confirmada",
    descricao: "Uma instituição aceitou e vai buscar o seu excedente.",
  },
];

const PARA_INSTITUICAO: Opcao[] = [
  { valor: "MATCH_CRIADO", texto: "Convite novo", descricao: "Há alimento para buscar perto de vocês." },
  { valor: "MATCH_EXPIRADO", texto: "Convite vencido", descricao: "O prazo de resposta terminou." },
  { valor: "MATCH_CANCELADO", texto: "Coleta cancelada", descricao: "Uma retirada de vocês foi desfeita." },
  { valor: "MATCH_CONCLUIDO", texto: "Coleta concluída", descricao: "Comprovante de cada coleta registrada." },
];

export default function PreferenciasPage() {
  const { data: session, status } = useSession();
  const { data, erro } = usePreferenciaNotificacao();

  if (status === "unauthenticated") {
    return <PrecisaEntrar titulo="Avisos por e-mail" texto="Entre para escolher o que quer receber." />;
  }

  const opcoes =
    session?.user?.role === "INSTITUICAO"
      ? PARA_INSTITUICAO
      : session?.user?.role === "ESTABELECIMENTO"
        ? PARA_DOADOR
        : [];

  return (
    <Pagina titulo="Avisos por e-mail" estreita>
      {erro && <Aviso tom="erro">{erro}</Aviso>}
      {!data && !erro && <Linhas />}
      {data && session?.user && opcoes.length === 0 && (
        <p>Contas de administração não recebem avisos de coleta.</p>
      )}
      {data && opcoes.length > 0 && <Formulario opcoes={opcoes} iniciais={data.preferencia.eventos} />}
    </Pagina>
  );
}

function Formulario({ opcoes, iniciais }: { opcoes: Opcao[]; iniciais: EventoWebhook[] }) {
  const { executar, carregando, erro, data: salvo } = useAtualizarPreferenciaNotificacao();
  const [eventos, setEventos] = useState(iniciais);

  const alternar = (evento: EventoWebhook) =>
    setEventos((atual) =>
      atual.includes(evento) ? atual.filter((e) => e !== evento) : [...atual, evento],
    );

  async function aoEnviar(e: FormEvent) {
    e.preventDefault();
    await executar("/api/usuario/preferencia-notificacao", { eventos });
  }

  return (
    <form onSubmit={aoEnviar} className="flex flex-col gap-6">
      <div className="divide-y divide-linha border-y border-linha">
        {opcoes.map(({ valor, texto, descricao }) => (
          <label key={valor} className="flex cursor-pointer items-start gap-4 py-4">
            <input
              type="checkbox"
              checked={eventos.includes(valor)}
              onChange={() => alternar(valor)}
              className="mt-0.5 h-6 w-6 shrink-0 accent-tomate"
            />
            <span>
              <span className="block font-semibold">{texto}</span>
              <span className="block text-sm text-tinta-suave">{descricao}</span>
            </span>
          </label>
        ))}
      </div>
      {erro && <Aviso tom="erro">{erro}</Aviso>}
      {salvo && <Aviso tom="sucesso">Avisos atualizados.</Aviso>}
      <Botao type="submit" carregando={carregando} className="self-start">
        Salvar
      </Botao>
    </form>
  );
}
