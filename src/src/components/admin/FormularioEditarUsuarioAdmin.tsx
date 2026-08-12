"use client";

import { useState, FormEvent } from "react";
import { Entrada, Selecao } from "@/components/ui/Campo";
import { Botao } from "@/components/ui/Botao";
import { useAtualizarUsuarioAdmin } from "@/lib/hooks/useAdmin";
import type { UsuarioAdmin } from "@/types/admin";

const ROLES = [
  { valor: "ESTABELECIMENTO", texto: "Estabelecimento" },
  { valor: "INSTITUICAO", texto: "Instituição" },
  { valor: "ADMIN", texto: "Administrador" },
];

export function FormularioEditarUsuarioAdmin({
  usuario,
  aoSalvar,
}: {
  usuario: UsuarioAdmin;
  aoSalvar: () => void;
}) {
  const { executar, carregando, erro } = useAtualizarUsuarioAdmin();
  const [nome, setNome] = useState(usuario.nome);
  const [email, setEmail] = useState(usuario.email);
  const [role, setRole] = useState(usuario.role);
  const [senha, setSenha] = useState("");

  async function aoEnviar(e: FormEvent) {
    e.preventDefault();
    const resultado = await executar(`/api/admin/usuarios/${usuario.id}`, {
      nome,
      email,
      role,
      ...(senha ? { senha } : {}),
    });
    if (resultado) aoSalvar();
  }

  return (
    <form onSubmit={aoEnviar} className="flex flex-col gap-4">
      <Entrada rotulo="Nome" id="nome-edit" required value={nome} onChange={(e) => setNome(e.target.value)} />
      <Entrada
        rotulo="Email"
        id="email-edit"
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <Selecao
        rotulo="Papel"
        id="role-edit"
        required
        opcoes={ROLES}
        value={role}
        onChange={(e) => setRole(e.target.value as typeof role)}
      />
      <Entrada
        rotulo="Nova senha"
        id="senha-edit"
        type="password"
        dica="Deixe em branco para manter a senha atual"
        value={senha}
        onChange={(e) => setSenha(e.target.value)}
      />

      {erro && (
        <p className="text-sm text-vermelho bg-vermelho/10 border border-vermelho/30 rounded-lg px-3 py-2">
          {erro}
        </p>
      )}

      <Botao type="submit" carregando={carregando} className="mt-1">
        Salvar alterações
      </Botao>
    </form>
  );
}
