"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { Entrada, Selecao } from "@/components/ui/Campo";
import { Botao } from "@/components/ui/Botao";

type Role = "ESTABELECIMENTO" | "INSTITUICAO";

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

export default function RegistroPage() {
  const router = useRouter();
  const [role, setRole] = useState<Role>("ESTABELECIMENTO");
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [erros, setErros] = useState<Record<string, string>>({});

  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");

  const [nomeOrg, setNomeOrg] = useState("");
  const [tipo, setTipo] = useState(TIPOS_ESTABELECIMENTO[0].valor);
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [capacidadeKg, setCapacidadeKg] = useState("");

  function trocarRole(novoRole: Role) {
    setRole(novoRole);
    setTipo(novoRole === "ESTABELECIMENTO" ? TIPOS_ESTABELECIMENTO[0].valor : TIPOS_INSTITUICAO[0].valor);
    setErros({});
  }

  function obterLocalizacao() {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      setLatitude(pos.coords.latitude.toFixed(6));
      setLongitude(pos.coords.longitude.toFixed(6));
    });
  }

  async function aoEnviar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setErros({});
    setCarregando(true);

    const corpo =
      role === "ESTABELECIMENTO"
        ? {
            role,
            nome,
            email,
            senha,
            estabelecimento: {
              nome: nomeOrg,
              tipo,
              latitude: Number(latitude),
              longitude: Number(longitude),
            },
          }
        : {
            role,
            nome,
            email,
            senha,
            instituicao: {
              nome: nomeOrg,
              tipo,
              latitude: Number(latitude),
              longitude: Number(longitude),
              ...(capacidadeKg ? { capacidadeKg: Number(capacidadeKg) } : {}),
            },
          };

    try {
      const res = await fetch("/api/auth/registrar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(corpo),
      });
      const dados = await res.json();

      if (!res.ok) {
        if (dados?.erro?.fieldErrors) {
          const planas: Record<string, string> = {};
          for (const [campo, msgs] of Object.entries(dados.erro.fieldErrors)) {
            if (Array.isArray(msgs) && msgs[0]) planas[campo] = msgs[0] as string;
          }
          setErros(planas);
        }
        setErro(dados?.erro?.message ?? dados?.erro ?? "Não foi possível concluir o cadastro.");
        setCarregando(false);
        return;
      }

      const entrada = await signIn("credentials", { email, senha, redirect: false });
      setCarregando(false);

      if (entrada && !entrada.error) {
        router.push("/dashboard");
        router.refresh();
      } else {
        router.push("/login");
      }
    } catch {
      setErro("Falha de conexão. Tente novamente.");
      setCarregando(false);
    }
  }

  return (
    <div className="anim-subir">
      <h1 className="font-display text-3xl tracking-tight">Crie sua conta</h1>
      <p className="mt-2 text-sm text-grafite-suave">
        Escolha como você participa da rede ReColhe.
      </p>

      <div className="mt-6 grid grid-cols-2 gap-2 p-1 rounded-lg bg-creme-alto border border-linha">
        <button
          type="button"
          onClick={() => trocarRole("ESTABELECIMENTO")}
          className={`rounded-md py-2 text-sm font-medium transition-colors ${
            role === "ESTABELECIMENTO" ? "bg-lima text-creme" : "text-grafite-suave hover:text-grafite"
          }`}
        >
          Estabelecimento
        </button>
        <button
          type="button"
          onClick={() => trocarRole("INSTITUICAO")}
          className={`rounded-md py-2 text-sm font-medium transition-colors ${
            role === "INSTITUICAO" ? "bg-ambar text-creme" : "text-grafite-suave hover:text-grafite"
          }`}
        >
          Instituição
        </button>
      </div>

      <form onSubmit={aoEnviar} className="mt-6 flex flex-col gap-5">
        <Entrada
          rotulo="Seu nome"
          id="nome"
          required
          value={nome}
          onChange={(e) => setNome(e.target.value)}
        />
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

        <div className="h-px bg-creme-alto-2 my-1" />

        <Entrada
          rotulo={role === "ESTABELECIMENTO" ? "Nome do estabelecimento" : "Nome da instituição"}
          id="nomeOrg"
          required
          erro={erros.nome}
          value={nomeOrg}
          onChange={(e) => setNomeOrg(e.target.value)}
        />

        <Selecao
          rotulo="Tipo"
          id="tipo"
          required
          erro={erros.tipo}
          opcoes={role === "ESTABELECIMENTO" ? TIPOS_ESTABELECIMENTO : TIPOS_INSTITUICAO}
          value={tipo}
          onChange={(e) => setTipo(e.target.value)}
        />

        {role === "INSTITUICAO" && (
          <Entrada
            rotulo="Capacidade de recebimento"
            id="capacidadeKg"
            type="number"
            min={0}
            step="0.1"
            dica="Em quilos, opcional"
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
            erro={erros.latitude}
            value={latitude}
            onChange={(e) => setLatitude(e.target.value)}
          />
          <Entrada
            rotulo="Longitude"
            id="longitude"
            type="number"
            step="any"
            required
            erro={erros.longitude}
            value={longitude}
            onChange={(e) => setLongitude(e.target.value)}
          />
        </div>
        <button
          type="button"
          onClick={obterLocalizacao}
          className="text-xs text-lima-alta hover:underline self-start -mt-2"
        >
          Usar minha localização atual
        </button>

        {erro && (
          <p className="text-sm text-vermelho bg-vermelho/10 border border-vermelho/30 rounded-lg px-3 py-2">
            {erro}
          </p>
        )}

        <Botao type="submit" carregando={carregando} className="w-full mt-1">
          Criar conta
        </Botao>
      </form>

      <p className="mt-8 text-sm text-grafite-suave text-center">
        Já tem conta?{" "}
        <Link href="/login" className="text-lima-alta hover:underline">
          Entrar
        </Link>
      </p>
    </div>
  );
}
