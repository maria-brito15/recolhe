"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { Botao } from "@/components/ui/Botao";

export function MenuConta({
  usuario,
}: {
  usuario: { name?: string | null; role?: string };
}) {
  const [aberto, setAberto] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function aoClicarFora(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setAberto(false);
    }
    document.addEventListener("mousedown", aoClicarFora);
    return () => document.removeEventListener("mousedown", aoClicarFora);
  }, []);

  const linkCadastro =
    usuario.role === "ESTABELECIMENTO"
      ? { href: "/cadastro/estabelecimento", texto: "Meu estabelecimento" }
      : usuario.role === "INSTITUICAO"
        ? { href: "/cadastro/instituicao", texto: "Minha instituição" }
        : null;

  return (
    <div className="relative" ref={ref}>
      <Botao variante="secundario" tamanho="sm" onClick={() => setAberto((v) => !v)}>
        Painel · {usuario.name?.split(" ")[0] ?? "Conta"}
      </Botao>

      {aberto && (
        <div className="absolute right-0 mt-2 w-52 rounded-xl border border-linha bg-creme-alto-2 shadow-xl overflow-hidden anim-subir">
          <Link
            href="/dashboard"
            className="block px-4 py-2.5 text-sm text-grafite hover:bg-grafite/6"
            onClick={() => setAberto(false)}
          >
            Painel
          </Link>
          {linkCadastro && (
            <Link
              href={linkCadastro.href}
              className="block px-4 py-2.5 text-sm text-grafite hover:bg-grafite/6"
              onClick={() => setAberto(false)}
            >
              {linkCadastro.texto}
            </Link>
          )}
          <Link
            href="/preferencias"
            className="block px-4 py-2.5 text-sm text-grafite hover:bg-grafite/6"
            onClick={() => setAberto(false)}
          >
            Notificações
          </Link>
          {usuario.role === "ADMIN" && (
            <Link
              href="/admin"
              className="block px-4 py-2.5 text-sm text-ambar-alta hover:bg-grafite/6"
              onClick={() => setAberto(false)}
            >
              Administração
            </Link>
          )}
          <button
            onClick={() => signOut({ callbackUrl: "/" })}
            className="w-full text-left px-4 py-2.5 text-sm text-vermelho hover:bg-grafite/6 border-t border-linha"
          >
            Sair
          </button>
        </div>
      )}
    </div>
  );
}
