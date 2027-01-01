import type { Metadata } from "next";
import { Logo } from "@/components/layout/Logo";
import { BotaoLink } from "@/components/ui/Botao";

export const metadata: Metadata = { title: "Página não encontrada" };

export default function NaoEncontrada() {
  return (
    <main
      id="conteudo"
      className="sobre-cor flex flex-1 flex-col items-start justify-center gap-6 bg-tomate px-6 py-20 text-papel sm:px-16"
    >
      <Logo claro className="text-2xl" />
      <h1 className="cartaz text-6xl text-manteiga sm:text-8xl">Essa banca fechou.</h1>
      <p className="max-w-md text-lg">O endereço não existe ou a página foi removida.</p>
      <BotaoLink href="/" variante="destaque" tamanho="lg">
        Voltar ao início
      </BotaoLink>
    </main>
  );
}
