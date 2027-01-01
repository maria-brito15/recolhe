"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import type { UsuarioNav } from "./navegacao";

const ITEM = "block w-full cursor-pointer px-4 py-3 text-left hover:bg-papel-3";

/** <details> já traz o botão, o estado aberto e o teclado. Aqui só fechamos ao sair dele. */
export function MenuConta({ usuario }: { usuario: UsuarioNav }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const caminho = usePathname();

  useEffect(() => {
    const fechar = () => ref.current?.removeAttribute("open");
    fechar();

    const aoClicar = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) fechar();
    };
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || !ref.current?.open) return;
      fechar();
      ref.current.querySelector("summary")?.focus();
    };
    document.addEventListener("click", aoClicar);
    document.addEventListener("keydown", aoTeclar);
    return () => {
      document.removeEventListener("click", aoClicar);
      document.removeEventListener("keydown", aoTeclar);
    };
  }, [caminho]);

  return (
    <details ref={ref} className="relative">
      <summary className="flex min-h-11 max-w-44 cursor-pointer list-none items-center gap-2 rounded-full border-2 border-tinta px-4 font-semibold [&::-webkit-details-marker]:hidden">
        <span className="truncate">{usuario.name?.split(" ")[0] ?? "Conta"}</span>
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
          <path d="M2 4l4 4 4-4" stroke="currentColor" strokeWidth="2" />
        </svg>
      </summary>
      <div className="absolute right-0 mt-2 w-56 overflow-hidden rounded-2xl border-2 border-tinta bg-papel">
        <Link href="/preferencias" className={ITEM}>
          Avisos por e-mail
        </Link>
        <Link href="/sobre" className={ITEM}>
          Sobre o ReColhe
        </Link>
        <button
          type="button"
          onClick={() => signOut({ callbackUrl: "/" })}
          className={`${ITEM} border-t border-linha font-semibold text-erro`}
        >
          Sair
        </button>
      </div>
    </details>
  );
}
