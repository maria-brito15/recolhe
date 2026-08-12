"use client";

import { useState, FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { Entrada } from "@/components/ui/Campo";
import { Botao } from "@/components/ui/Botao";

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function aoEnviar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setCarregando(true);

    const resultado = await signIn("credentials", {
      email,
      senha,
      redirect: false,
    });

    setCarregando(false);

    if (!resultado || resultado.error) {
      setErro("Email ou senha incorretos. Confira e tente de novo.");
      return;
    }

    const destino = searchParams.get("callbackUrl") || "/dashboard";
    router.push(destino);
    router.refresh();
  }

  return (
    <div className="anim-subir">
      <h1 className="font-display text-3xl tracking-tight">Bem-vindo de volta</h1>
      <p className="mt-2 text-sm text-grafite-suave">
        Entre para gerenciar seus excedentes e acompanhar suas doações.
      </p>

      <form onSubmit={aoEnviar} className="mt-8 flex flex-col gap-5">
        <Entrada
          rotulo="Email"
          id="email"
          type="email"
          autoComplete="email"
          placeholder="voce@exemplo.com"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Entrada
          rotulo="Senha"
          id="senha"
          type="password"
          autoComplete="current-password"
          placeholder="••••••••"
          required
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
        />

        {erro && (
          <p className="text-sm text-vermelho bg-vermelho/10 border border-vermelho/30 rounded-lg px-3 py-2">
            {erro}
          </p>
        )}

        <Botao type="submit" carregando={carregando} className="w-full mt-1">
          Entrar
        </Botao>
      </form>

      <p className="mt-8 text-sm text-grafite-suave text-center">
        Ainda não tem conta?{" "}
        <Link href="/registro" className="text-lima-alta hover:underline">
          Cadastre-se
        </Link>
      </p>
    </div>
  );
}
