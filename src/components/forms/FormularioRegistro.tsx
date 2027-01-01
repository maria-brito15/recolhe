"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { LOCAL_VAZIO, localPreenchido, SeletorLocal } from "@/components/mapa/SeletorLocal";
import { Aviso } from "@/components/ui/Aviso";
import { Botao } from "@/components/ui/Botao";
import { Entrada, Selecao } from "@/components/ui/Campo";
import { errosPorCampo, mensagemDeErro } from "@/lib/erro-api";
import { opcoesDe, ROTULO_TIPO_ESTABELECIMENTO, ROTULO_TIPO_INSTITUICAO } from "@/lib/rotulos";

type Perfil = "ESTABELECIMENTO" | "INSTITUICAO";

const PERFIS: { valor: Perfil; titulo: string; texto: string }[] = [
  { valor: "ESTABELECIMENTO", titulo: "Quero doar", texto: "Feira, mercado ou produtor" },
  { valor: "INSTITUICAO", titulo: "Quero receber", texto: "ONG, banco de alimentos ou cozinha" },
];

const TIPOS = {
  ESTABELECIMENTO: opcoesDe(ROTULO_TIPO_ESTABELECIMENTO),
  INSTITUICAO: opcoesDe(ROTULO_TIPO_INSTITUICAO),
};

export function FormularioRegistro({ perfilInicial }: { perfilInicial: Perfil }) {
  const router = useRouter();
  const [perfil, setPerfil] = useState<Perfil>(perfilInicial);
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [nomeOrg, setNomeOrg] = useState("");
  const [tipo, setTipo] = useState(TIPOS[perfilInicial][0].valor);
  const [capacidadeKg, setCapacidadeKg] = useState("");
  const [local, setLocal] = useState(LOCAL_VAZIO);

  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [erros, setErros] = useState<Record<string, string>>({});

  const ehDoador = perfil === "ESTABELECIMENTO";

  function trocarPerfil(novo: Perfil) {
    setPerfil(novo);
    setTipo(TIPOS[novo][0].valor);
  }

  async function aoEnviar(e: FormEvent) {
    e.preventDefault();
    setErros({});
    if (!localPreenchido(local)) {
      setErro("Marque no mapa onde fica. É assim que calculamos quem está mais perto.");
      return;
    }
    setErro(null);
    setCarregando(true);

    const organizacao = {
      nome: nomeOrg,
      tipo,
      latitude: Number(local.latitude),
      longitude: Number(local.longitude),
    };

    try {
      const res = await fetch("/api/auth/registrar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: perfil,
          nome,
          email,
          senha,
          ...(ehDoador
            ? { estabelecimento: organizacao }
            : {
                instituicao: {
                  ...organizacao,
                  ...(capacidadeKg && { capacidadeKg: Number(capacidadeKg) }),
                },
              }),
        }),
      });

      if (!res.ok) {
        const corpo: unknown = await res.json();
        setErros(errosPorCampo(corpo));
        setErro(mensagemDeErro(corpo));
        setCarregando(false);
        return;
      }

      const entrada = await signIn("credentials", { email, senha, redirect: false });
      router.push(entrada && !entrada.error ? "/dashboard" : "/login");
      router.refresh();
    } catch {
      setErro("Falha de conexão. Confira a internet e tente de novo.");
      setCarregando(false);
    }
  }

  return (
    <>
      <h1 className="cartaz text-5xl">Criar conta</h1>

      <form onSubmit={aoEnviar} className="mt-8 flex flex-col gap-5">
        <fieldset className="grid grid-cols-2 gap-3">
          <legend className="sr-only">Como você participa</legend>
          {PERFIS.map(({ valor, titulo, texto }) => (
            <label
              key={valor}
              className="cursor-pointer rounded-2xl border-2 border-tinta/50 p-4 has-checked:border-tinta has-checked:bg-manteiga has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-anil"
            >
              <input
                type="radio"
                name="perfil"
                className="sr-only"
                checked={perfil === valor}
                onChange={() => trocarPerfil(valor)}
              />
              <span className="block font-display text-lg font-bold">{titulo}</span>
              <span className="mt-1 block text-sm">{texto}</span>
            </label>
          ))}
        </fieldset>

        <Entrada
          rotulo="Seu nome"
          id="nome"
          autoComplete="name"
          required
          erro={erros.nome}
          value={nome}
          onChange={(e) => setNome(e.target.value)}
        />
        <Entrada
          rotulo="E-mail"
          id="email"
          type="email"
          autoComplete="email"
          required
          erro={erros.email}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Entrada
          rotulo="Senha"
          id="senha"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
          dica="Pelo menos 8 caracteres"
          erro={erros.senha}
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
        />

        <hr className="my-2 border-linha" />

        <Entrada
          rotulo={ehDoador ? "Nome do estabelecimento" : "Nome da instituição"}
          id="nomeOrg"
          autoComplete="organization"
          required
          value={nomeOrg}
          onChange={(e) => setNomeOrg(e.target.value)}
        />
        <Selecao
          rotulo="Tipo"
          id="tipo"
          required
          opcoes={TIPOS[perfil]}
          value={tipo}
          onChange={(e) => setTipo(e.target.value)}
        />
        {!ehDoador && (
          <Entrada
            rotulo="Quantos kg vocês conseguem receber por vez"
            id="capacidadeKg"
            type="number"
            inputMode="decimal"
            min={0.1}
            step="any"
            required={false}
            dica="Só chegam convites que cabem nessa quantidade."
            value={capacidadeKg}
            onChange={(e) => setCapacidadeKg(e.target.value)}
          />
        )}
        <SeletorLocal valor={local} aoMudar={setLocal} />

        {erro && <Aviso tom="erro">{erro}</Aviso>}
        <Botao type="submit" tamanho="lg" carregando={carregando}>
          Criar conta
        </Botao>
      </form>

      <p className="mt-6">
        Já tem conta?{" "}
        <Link href="/login" className="inline-block py-2 font-semibold underline underline-offset-4">
          Entrar
        </Link>
      </p>
    </>
  );
}
