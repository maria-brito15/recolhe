import Link from "next/link";
import { Logo } from "@/components/layout/Logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[2fr_3fr]">
      <header className="sobre-cor flex flex-col justify-between bg-tomate px-4 py-5 sm:px-10 lg:sticky lg:top-0 lg:h-dvh lg:py-10">
        <Link href="/" aria-label="ReColhe, página inicial" className="self-start">
          <Logo claro className="text-2xl" />
        </Link>
        <p className="cartaz hidden text-7xl text-manteiga lg:block xl:text-8xl">
          Sobrou? Tem quem busque.
        </p>
      </header>
      <main id="conteudo" className="flex justify-center px-4 py-10 sm:px-10 lg:items-center">
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}
