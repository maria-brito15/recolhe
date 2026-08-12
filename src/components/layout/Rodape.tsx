import Link from "next/link";
import { Logo } from "./Logo";

export function Rodape() {
  return (
    <footer className="border-t border-linha mt-auto">
      <div className="mx-auto max-w-6xl px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="flex flex-col gap-2">
          <Logo className="text-lg" />
          <p className="text-sm text-grafite/70 max-w-sm">
            O excedente de hoje é a refeição de alguém amanhã. Conectamos quem
            colhe demais a quem precisa.
          </p>
        </div>
        <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-grafite">
          <Link href="/excedentes" className="hover:text-lima-escura transition-colors">
            Ver excedentes
          </Link>
          <Link href="/sobre" className="hover:text-lima-escura transition-colors">
            Sobre o projeto
          </Link>
          <Link href="/cadastro/estabelecimento" className="hover:text-lima-escura transition-colors">
            Sou estabelecimento
          </Link>
          <Link href="/cadastro/instituicao" className="hover:text-lima-escura transition-colors">
            Sou instituição
          </Link>
        </nav>
      </div>
    </footer>
  );
}

