import Link from "next/link";
import { Logo } from "./Logo";

const LINKS = [
  { href: "/registro?perfil=estabelecimento", texto: "Quero doar" },
  { href: "/registro?perfil=instituicao", texto: "Quero receber" },
  { href: "/sobre", texto: "Sobre o projeto" },
  { href: "https://github.com/maria-brito15/recolhe", texto: "Código no GitHub" },
];

export function Rodape({ comBarra = false }: { comBarra?: boolean }) {
  return (
    <footer
      className={`sobre-cor mt-auto bg-tinta text-papel ${comBarra ? "pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0" : ""}`}
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between">
        <Logo claro className="text-2xl" />
        <nav aria-label="Rodapé" className="flex flex-wrap gap-x-6">
          {LINKS.map(({ href, texto }) => (
            <Link key={href} href={href} className="py-2.5 underline-offset-4 hover:underline">
              {texto}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
