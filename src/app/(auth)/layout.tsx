import Link from "next/link";
import { Logo } from "@/components/layout/Logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Painel visual — só em telas largas */}
      <div className="hidden lg:flex relative flex-col justify-between p-12 border-r border-linha overflow-hidden">
        <div
          className="absolute inset-0 -z-10"
          style={{
            background:
              "radial-gradient(80% 60% at 20% 0%, rgba(111,154,46,0.12), transparent 60%), radial-gradient(60% 50% at 100% 100%, rgba(200,129,31,0.10), transparent 60%)",
          }}
          aria-hidden="true"
        />
        <Link href="/">
          <Logo className="text-xl" />
        </Link>

        <div className="max-w-md">
          <p className="font-display italic text-2xl leading-snug text-grafite">
            &ldquo;O que sobra na feira de manhã não precisa virar lixo à
            tarde.&rdquo;
          </p>
          <p className="mt-4 text-sm text-grafite-suave">
            Cada excedente cadastrado é uma refeição a menos desperdiçada e
            uma a mais na mesa de quem precisa.
          </p>
        </div>

        <div className="flex gap-8 tipo-num text-sm text-grafite-suave">
          <div>
            <span className="text-lima-alta text-lg block">FEIRA</span>
            Estabelecimentos
          </div>
          <div>
            <span className="text-ambar-alta text-lg block">ONG</span>
            Instituições
          </div>
        </div>
      </div>

      {/* Conteúdo */}
      <div className="flex flex-col items-center justify-center px-6 py-16">
        <div className="w-full max-w-sm">
          <Link href="/" className="lg:hidden mb-10 inline-block">
            <Logo className="text-xl" />
          </Link>
          {children}
        </div>
      </div>
    </div>
  );
}
