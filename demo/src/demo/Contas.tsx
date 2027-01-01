"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Aviso } from "@/components/ui/Aviso";
import { signIn } from "./sessao";

const SENHA = "recolhe123";
const CONTAS = [
  { email: "mercado@recolhe.com", nome: "Mercado Savassi", papel: "Doa: publica a sobra e acompanha os convites" },
  { email: "ong@recolhe.com", nome: "ONG Mesa Solidária", papel: "Recebe: aceita convites e monta a rota" },
  { email: "admin@recolhe.com", nome: "Administração", papel: "Vê usuários, auditoria e webhooks", destino: "/admin" },
];

export function Contas() {
  const router = useRouter();
  const [entrando, setEntrando] = useState<string | null>(null);
  const [falhou, setFalhou] = useState(false);

  async function entrar(email: string, destino: string) {
    setFalhou(false);
    setEntrando(email);
    try {
      const { error } = await signIn("credentials", { email, senha: SENHA });
      if (!error) return router.push(destino);
      setFalhou(true);
    } catch (e) {
      console.error("[demo] entrada:", e);
      setFalhou(true);
    }
    setEntrando(null);
  }

  return (
    <div>
      <ul className="divide-y-2 divide-tinta border-y-2 border-tinta">
        {CONTAS.map(({ email, nome, papel, destino = "/dashboard" }) => (
          <li key={email}>
            <button
              type="button"
              disabled={entrando !== null}
              onClick={() => entrar(email, destino)}
              className="flex w-full cursor-pointer flex-col py-3 text-left hover:bg-manteiga-clara disabled:cursor-wait"
            >
              <span className="font-display text-lg font-bold underline underline-offset-4">
                {entrando === email ? "Abrindo o sistema…" : `Entrar como ${nome}`}
              </span>
              <span className="text-tinta-suave">{papel}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-tinta-suave">A primeira entrada baixa o banco de dados e pode levar alguns segundos.</p>
      {falhou && (
        <div className="mt-3">
          <Aviso tom="erro">Não foi possível entrar. Se você trocou a senha desta conta, recomece a demonstração.</Aviso>
        </div>
      )}
    </div>
  );
}
