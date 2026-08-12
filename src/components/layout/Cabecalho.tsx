import Link from "next/link";
import { Logo } from "./Logo";
import { Botao } from "@/components/ui/Botao";
import { MenuConta } from "./MenuConta";

interface CabecalhoProps {
  usuario?: { name?: string | null; role?: string } | null;
}

const LINKS_PUBLICOS = [
  { href: "/excedentes", texto: "Excedentes" },
  { href: "/sobre", texto: "Sobre" },
];

export function Cabecalho({ usuario }: CabecalhoProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-linha bg-creme/85 backdrop-blur-md">
      <div className="mx-auto max-w-6xl px-6 py-4 flex items-center justify-between gap-6">
        <Link href="/" className="shrink-0">
          <Logo className="text-xl" />
        </Link>

        <nav className="hidden md:flex items-center gap-1 text-sm">
          {LINKS_PUBLICOS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="px-3 py-2 rounded-md text-grafite-suave hover:text-grafite hover:bg-creme-alto-2 transition-colors"
            >
              {link.texto}
            </Link>
          ))}
          {usuario?.role === "ADMIN" && (
            <Link
              href="/docs"
              className="px-3 py-2 rounded-md text-grafite-suave hover:text-grafite hover:bg-creme-alto-2 transition-colors"
            >
              API
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-2">
          {usuario ? (
            <MenuConta usuario={usuario} />
          ) : (
            <>
              <Link href="/login" className="hidden sm:block">
                <Botao variante="fantasma" tamanho="sm">
                  Entrar
                </Botao>
              </Link>
              <Link href="/registro">
                <Botao variante="primario" tamanho="sm">
                  Cadastrar excedente
                </Botao>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
