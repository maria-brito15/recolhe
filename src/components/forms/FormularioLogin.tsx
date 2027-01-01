"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { Aviso } from "@/components/ui/Aviso";
import { Botao } from "@/components/ui/Botao";
import { Entrada } from "@/components/ui/Campo";

export function FormularioLogin({ destino }: { destino: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function aoEnviar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setCarregando(true);

    try {
      const resultado = await signIn("credentials", { email, senha, redirect: false });
      if (resultado && !resultado.error) {
        router.push(destino);
        router.refresh();
        return;
      }
      setErro(
        resultado?.code === "muitas_tentativas"
          ? "Muitas tentativas seguidas. Aguarde 15 minutos e tente de novo."
          : "E-mail ou senha incorretos.",
      );
    } catch {
      setErro("Falha de conexão. Confira a internet e tente de novo.");
    }
    setCarregando(false);
  }

  return (
    <>
      <h1 className="cartaz text-5xl">Entrar</h1>
      <form onSubmit={aoEnviar} className="mt-8 flex flex-col gap-5">
        <Entrada
          rotulo="E-mail"
          id="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Entrada
          rotulo="Senha"
          id="senha"
          type="password"
          autoComplete="current-password"
          required
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
        />
        {erro && <Aviso tom="erro">{erro}</Aviso>}
        <Botao type="submit" tamanho="lg" carregando={carregando}>
          Entrar
        </Botao>
      </form>
      <p className="mt-6">
        Não tem conta?{" "}
        <Link href="/registro" className="inline-block py-2 font-semibold underline underline-offset-4">
          Criar agora
        </Link>
      </p>
    </>
  );
}
