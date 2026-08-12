"use client";

import { useState, FormEvent } from "react";
import { Entrada, Selecao } from "@/components/ui/Campo";
import { Botao } from "@/components/ui/Botao";
import { useCriarUsuarioAdmin } from "@/lib/hooks/useAdmin";
import type { RoleUsuario } from "@/types/admin";

const ROLES = [
  { valor: "ESTABELECIMENTO", texto: "Estabelecimento" },
  { valor: "INSTITUICAO", texto: "Instituição" },
  { valor: "ADMIN", texto: "Administrador" },
];

const TIPOS_ESTABELECIMENTO = [
  { valor: "FEIRA", texto: "Feira" },
  { valor: "MERCADO", texto: "Mercado" },
  { valor: "PRODUTOR", texto: "Produtor" },
];

const TIPOS_INSTITUICAO = [
  { valor: "ONG", texto: "ONG" },
  { valor: "BANCO_DE_ALIMENTOS", texto: "Banco de alimentos" },
  { valor: "COZINHA_SOLIDARIA", texto: "Cozinha solidária" },
];

export function FormularioCriarUsuarioAdmin({ aoCriar }: { aoCriar: () => void }) {
  const { executar, carregando, erro } = useCriarUsuarioAdmin();

  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [role, setRole] = useState<RoleUsuario>("ESTABELECIMENTO");

  const [nomeOrg, setNomeOrg] = useState("");
  const [tipo, setTipo] = useState(TIPOS_ESTABELECIMENTO[0].valor);
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [capacidadeKg, setCapacidadeKg] = useState("");

  function trocarRole(novoRole: RoleUsuario) {
    setRole(novoRole);
    setTipo(novoRole === "INSTITUICAO" ? TIPOS_INSTITUICAO[0].valor : TIPOS_ESTABELECIMENTO[0].valor);
  }

  async function aoEnviar(e: FormEvent) {
    e.preventDefault();

    const resultado = await executar("/api/admin/usuarios", {
      nome,
      email,
      senha,
      role,
      ...(role === "ESTABELECIMENTO" && {
        estabelecimento: {
          nome: nomeOrg,
          tipo: tipo as "FEIRA" | "MERCADO" | "PRODUTOR",
          latitude: Number(latitude),
          longitude: Number(longitude),
        },
      }),
      ...(role === "INSTITUICAO" && {
        instituicao: {
          nome: nomeOrg,
          tipo: tipo as "ONG" | "BANCO_DE_ALIMENTOS" | "COZINHA_SOLIDARIA",
          latitude: Number(latitude),
          longitude: Number(longitude),
          ...(capacidadeKg ? { capacidadeKg: Number(capacidadeKg) } : {}),
        },
      }),
    });

    if (resultado) aoCriar();
  }

  return (
    <form onSubmit={aoEnviar} className="flex flex-col gap-4">
      <Entrada rotulo="Nome" id="nome" required value={nome} onChange={(e) => setNome(e.target.value)} />
      <Entrada
        rotulo="Email"
        id="email"
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <Entrada
        rotulo="Senha"
        id="senha"
        type="password"
        required
        dica="Mínimo de 8 caracteres"
        value={senha}
        onChange={(e) => setSenha(e.target.value)}
      />
      <Selecao
        rotulo="Papel"
        id="role"
        required
        opcoes={ROLES}
        value={role}
        onChange={(e) => trocarRole(e.target.value as RoleUsuario)}
      />

      {role !== "ADMIN" && (
        <>
          <div className="h-px bg-creme-alto-2 my-1" />
          <Entrada
            rotulo={role === "ESTABELECIMENTO" ? "Nome do estabelecimento" : "Nome da instituição"}
            id="nomeOrg"
            required
            value={nomeOrg}
            onChange={(e) => setNomeOrg(e.target.value)}
          />
          <Selecao
            rotulo="Tipo"
            id="tipo"
            required
            opcoes={role === "ESTABELECIMENTO" ? TIPOS_ESTABELECIMENTO : TIPOS_INSTITUICAO}
            value={tipo}
            onChange={(e) => setTipo(e.target.value)}
          />
          {role === "INSTITUICAO" && (
            <Entrada
              rotulo="Capacidade (kg)"
              id="capacidadeKg"
              type="number"
              min={0}
              step="0.1"
              dica="Opcional"
              value={capacidadeKg}
              onChange={(e) => setCapacidadeKg(e.target.value)}
            />
          )}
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
        </>
      )}

      {erro && (
        <p className="text-sm text-vermelho bg-vermelho/10 border border-vermelho/30 rounded-lg px-3 py-2">
          {erro}
        </p>
      )}

      <Botao type="submit" carregando={carregando} className="mt-1">
        Criar usuário
      </Botao>
    </form>
  );
}
