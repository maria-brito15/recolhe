import Link from "next/link";
import { BotaoLink } from "@/components/ui/Botao";
import { BarraInferior, LinksTopo } from "./LinksNav";
import { Logo } from "./Logo";
import { MenuConta } from "./MenuConta";
import { itensDe, type UsuarioNav } from "./navegacao";

const LINKS_VISITANTE = [
  { href: "/#como-funciona", texto: "Como funciona" },
  { href: "/sobre", texto: "Sobre" },
];

export function Cabecalho({ usuario }: { usuario?: UsuarioNav | null }) {
  const itens = usuario ? itensDe(usuario.role) : LINKS_VISITANTE;

  return (
    <>
      <header className="sticky top-0 z-30 border-b-2 border-tinta bg-papel">
        <div className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" aria-label="ReColhe, página inicial" className="shrink-0 py-2">
            <Logo className="text-2xl" />
          </Link>

          <LinksTopo itens={itens} />

          {usuario ? (
            <MenuConta usuario={usuario} />
          ) : (
            <div className="flex items-center gap-1">
              <BotaoLink href="/login" variante="fantasma" tamanho="sm">
                Entrar
              </BotaoLink>
              <BotaoLink href="/registro" tamanho="sm">
                Criar conta
              </BotaoLink>
            </div>
          )}
        </div>
      </header>
      {usuario && <BarraInferior itens={itens} />}
    </>
  );
}
