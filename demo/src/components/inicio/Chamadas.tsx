import { BotaoLink } from "@/components/ui/Botao";

export function ChamadaAbertura({ logado }: { logado: boolean }) {
  return (
    <>
      <BotaoLink href={logado ? "/dashboard" : "/demonstracao"} variante="destaque" tamanho="lg">
        {logado ? "Voltar ao painel de teste" : "Testar a demonstração"}
      </BotaoLink>
      <BotaoLink
        href="/#como-funciona"
        tamanho="lg"
        className="border-2 border-papel bg-transparent hover:bg-papel hover:text-tomate"
      >
        Como funciona
      </BotaoLink>
      <p className="basis-full text-papel">
        Esta é uma demonstração: as pessoas, os lugares e os números são inventados.
      </p>
    </>
  );
}

export function ChamadaFinal() {
  return (
    <BotaoLink href="/demonstracao" variante="destaque" tamanho="lg" className="shrink-0">
      Testar a demonstração
    </BotaoLink>
  );
}

export const TITULO_IMPACTO = "Coletado nesta demonstração, com dados de exemplo";
