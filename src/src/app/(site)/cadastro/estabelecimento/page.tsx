"use client";

import { useState, FormEvent } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useBuscarEstabelecimento, useAtualizarEstabelecimento } from "@/lib/hooks/useEstabelecimentos";
import { Entrada, Selecao } from "@/components/ui/Campo";
import { Botao } from "@/components/ui/Botao";
import { Cartao } from "@/components/ui/Cartao";
import { EstadoVazio } from "@/components/ui/EstadoVazio";

const TIPOS = [
  { valor: "FEIRA", texto: "Feira" },
  { valor: "MERCADO", texto: "Mercado" },
  { valor: "PRODUTOR", texto: "Produtor" },
];

export default function CadastroEstabelecimentoPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const usuario = session?.user;

  const { data, carregando: carregandoBusca } = useBuscarEstabelecimento(
    usuario?.estabelecimentoId ?? null,
  );
  const { executar, carregando, erro, data: salvo } = useAtualizarEstabelecimento();

  const [nome, setNome] = useState(data?.estabelecimento?.nome ?? "");
  const [tipo, setTipo] = useState<"FEIRA" | "MERCADO" | "PRODUTOR">(
    data?.estabelecimento?.tipo ?? "FEIRA",
  );
  const [latitude, setLatitude] = useState(
    data?.estabelecimento ? String(data.estabelecimento.latitude) : "",
  );
  const [longitude, setLongitude] = useState(
    data?.estabelecimento ? String(data.estabelecimento.longitude) : "",
  );

  async function aoEnviar(e: FormEvent) {
    e.preventDefault();
    if (!usuario?.estabelecimentoId) return;
    await executar(`/api/estabelecimentos/${usuario.estabelecimentoId}`, {
      nome,
      tipo: tipo as "FEIRA" | "MERCADO" | "PRODUTOR",
      latitude: Number(latitude),
      longitude: Number(longitude),
    });
  }

  if (status === "loading" || carregandoBusca) {
    return (
      <div className="mx-auto max-w-xl px-6 py-16 w-full">
        <div className="h-64 bg-creme-alto-2 rounded-2xl animate-pulse" />
      </div>
    );
  }

  if (!usuario || usuario.role !== "ESTABELECIMENTO" || !usuario.estabelecimentoId) {
    return (
      <div className="mx-auto max-w-md px-6 py-24 w-full">
        <EstadoVazio
          titulo="Esta página é para estabelecimentos"
          texto="Entre com uma conta de estabelecimento para editar esses dados."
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
      <span className="text-xs uppercase tracking-widest text-lima-alta">Meu estabelecimento</span>
      <h1 className="mt-2 font-display text-3xl tracking-tight">Dados do estabelecimento</h1>
      <p className="mt-2 text-grafite-suave">
        Mantenha nome, tipo e localização em dia para que o match encontre a
        distância certa.
      </p>

      <Cartao className="p-6 sm:p-8 mt-8">
        <form onSubmit={aoEnviar} className="flex flex-col gap-5">
          <Entrada rotulo="Nome" id="nome" required value={nome} onChange={(e) => setNome(e.target.value)} />
          <Selecao
            rotulo="Tipo"
            id="tipo"
            required
            opcoes={TIPOS}
            value={tipo}
            onChange={(e) =>
              setTipo(e.target.value as "FEIRA" | "MERCADO" | "PRODUTOR")
            }
          />
          <div className="grid grid-cols-2 gap-3">
            <Entrada
              rotulo="Latitude"
              id="latitude"
              type="number"
              step="any"
              required
              value={latitude}
              onChange={(e) => setLatitude(e.target.value)}
            />
            <Entrada
              rotulo="Longitude"
              id="longitude"
              type="number"
              step="any"
              required
              value={longitude}
              onChange={(e) => setLongitude(e.target.value)}
            />
          </div>

          {erro && (
            <p className="text-sm text-vermelho bg-vermelho/10 border border-vermelho/30 rounded-lg px-3 py-2">
              {erro}
            </p>
          )}
          {salvo && (
            <p className="text-sm text-lima-alta bg-lima/10 border border-lima/30 rounded-lg px-3 py-2">
              Dados salvos.
            </p>
          )}

          <div className="flex gap-3 mt-1">
            <Botao type="submit" carregando={carregando}>
              Salvar alterações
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
