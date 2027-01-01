"use client";

import { useState, FormEvent } from "react";
import { SeletorLocal } from "@/components/mapa/SeletorLocal";
import { Aviso } from "@/components/ui/Aviso";
import { Botao } from "@/components/ui/Botao";
import { Entrada, Selecao } from "@/components/ui/Campo";
import { useMutation } from "@/lib/hooks/useMutation";
import { opcoesDe } from "@/lib/rotulos";
import type { Estabelecimento, Instituicao } from "@/types/domain";

/** Edição de estabelecimento ou instituição. Recebe os dados já carregados. */
export function FormularioOrganizacao({
  url,
  inicial,
  tipos,
  comCapacidade = false,
}: {
  url: string;
  inicial: Estabelecimento | Instituicao;
  tipos: Record<string, string>;
  comCapacidade?: boolean;
}) {
  const { executar, carregando, erro, data: salvo } = useMutation<unknown>({
    method: "PATCH",
    invalidar: ["/api/estabelecimentos", "/api/instituicoes", "/api/excedentes"],
  });
  const [nome, setNome] = useState(inicial.nome);
  const [tipo, setTipo] = useState<string>(inicial.tipo);
  const [local, setLocal] = useState({
    latitude: String(inicial.latitude),
    longitude: String(inicial.longitude),
  });
  const [capacidadeKg, setCapacidadeKg] = useState(
    "capacidadeKg" in inicial && inicial.capacidadeKg != null ? String(inicial.capacidadeKg) : "",
  );

  async function aoEnviar(e: FormEvent) {
    e.preventDefault();
    await executar(url, {
      nome,
      tipo,
      latitude: Number(local.latitude),
      longitude: Number(local.longitude),
      // null apaga o limite; deixar de fora manteria o valor antigo.
      ...(comCapacidade && { capacidadeKg: capacidadeKg ? Number(capacidadeKg) : null }),
    });
  }

  return (
    <form onSubmit={aoEnviar} className="flex flex-col gap-5">
      <Entrada rotulo="Nome" id="nome" required value={nome} onChange={(e) => setNome(e.target.value)} />
      <Selecao
        rotulo="Tipo"
        id="tipo"
        required
        opcoes={opcoesDe(tipos)}
        value={tipo}
        onChange={(e) => setTipo(e.target.value)}
      />
      {comCapacidade && (
        <Entrada
          rotulo="Quantos kg vocês conseguem receber por vez"
          id="capacidadeKg"
          type="number"
          inputMode="decimal"
          min={0.1}
          step="any"
          required={false}
          dica="Só chegam convites que cabem nessa quantidade. Em branco, chegam todos."
          value={capacidadeKg}
          onChange={(e) => setCapacidadeKg(e.target.value)}
        />
      )}
      <SeletorLocal valor={local} aoMudar={setLocal} />
      {erro && <Aviso tom="erro">{erro}</Aviso>}
      {!!salvo && <Aviso tom="sucesso">Dados salvos.</Aviso>}
      <Botao type="submit" carregando={carregando} className="self-start">
        Salvar
      </Botao>
    </form>
  );
}
