"use client";

import { useState, FormEvent } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useBuscarInstituicao, useAtualizarInstituicao } from "@/lib/hooks/useInstituicoes";
import { Entrada, Selecao } from "@/components/ui/Campo";
import { Botao } from "@/components/ui/Botao";
import { Cartao } from "@/components/ui/Cartao";
import { EstadoVazio } from "@/components/ui/EstadoVazio";

const TIPOS = [
  { valor: "ONG", texto: "ONG" },
  { valor: "BANCO_DE_ALIMENTOS", texto: "Banco de alimentos" },
  { valor: "COZINHA_SOLIDARIA", texto: "Cozinha solidária" },
];

export default function CadastroInstituicaoPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const usuario = session?.user;

  const { data, carregando: carregandoBusca } = useBuscarInstituicao(
    usuario?.instituicaoId ?? null,
  );
  const { executar, carregando, erro, data: salvo } = useAtualizarInstituicao();

  const [nome, setNome] = useState(data?.instituicao?.nome ?? "");
  const [tipo, setTipo] = useState<"ONG" | "BANCO_DE_ALIMENTOS" | "COZINHA_SOLIDARIA">(
    data?.instituicao?.tipo ?? "ONG",
  );
  const [latitude, setLatitude] = useState(
    data?.instituicao ? String(data.instituicao.latitude) : "",
  );
  const [longitude, setLongitude] = useState(
    data?.instituicao ? String(data.instituicao.longitude) : "",
  );
  const [capacidadeKg, setCapacidadeKg] = useState(
    data?.instituicao?.capacidadeKg != null ? String(data.instituicao.capacidadeKg) : "",
  );

  async function aoEnviar(e: FormEvent) {
    e.preventDefault();
    if (!usuario?.instituicaoId) return;
    await executar(`/api/instituicoes/${usuario.instituicaoId}`, {
      nome,
      tipo: tipo as "ONG" | "BANCO_DE_ALIMENTOS" | "COZINHA_SOLIDARIA",
      latitude: Number(latitude),
      longitude: Number(longitude),
      ...(capacidadeKg ? { capacidadeKg: Number(capacidadeKg) } : {}),
    });
  }

  if (status === "loading" || carregandoBusca) {
    return (
      <div className="mx-auto max-w-xl px-6 py-16 w-full">
        <div className="h-64 bg-creme-alto-2 rounded-2xl animate-pulse" />
      </div>
    );
  }

  if (!usuario || usuario.role !== "INSTITUICAO" || !usuario.instituicaoId) {
    return (
      <div className="mx-auto max-w-md px-6 py-24 w-full">
        <EstadoVazio
          titulo="Esta página é para instituições"
          texto="Entre com uma conta de instituição para editar esses dados."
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
      <span className="text-xs uppercase tracking-widest text-ambar-alta">Minha instituição</span>
      <h1 className="mt-2 font-display text-3xl tracking-tight">Dados da instituição</h1>
      <p className="mt-2 text-grafite-suave">
        Capacidade e localização atualizadas ajudam o match a priorizar o que
        você realmente consegue receber.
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
              setTipo(
                e.target.value as "ONG" | "BANCO_DE_ALIMENTOS" | "COZINHA_SOLIDARIA",
              )
            }
          />
          <Entrada
            rotulo="Capacidade de recebimento (kg)"
            id="capacidadeKg"
            type="number"
            min={0}
            step="0.1"
            dica="Opcional"
            value={capacidadeKg}
            onChange={(e) => setCapacidadeKg(e.target.value)}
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
