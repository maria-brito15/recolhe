import { BotaoLink } from "@/components/ui/Botao";

/** Botões da abertura. A demonstração troca este arquivo pelo dela (demo/src/components/inicio). */
export function ChamadaAbertura({ logado }: { logado: boolean }) {
  if (logado) {
    return (
      <BotaoLink href="/dashboard" variante="destaque" tamanho="lg">
        Abrir meu painel
      </BotaoLink>
    );
  }
  return (
    <>
      <BotaoLink href="/registro?perfil=estabelecimento" variante="destaque" tamanho="lg">
        Tenho alimento para doar
      </BotaoLink>
      <BotaoLink
        href="/registro?perfil=instituicao"
        tamanho="lg"
        className="border-2 border-papel bg-transparent hover:bg-papel hover:text-tomate"
      >
        Quero receber
      </BotaoLink>
    </>
  );
}

export function ChamadaFinal() {
  return (
    <BotaoLink href="/registro" variante="destaque" tamanho="lg" className="shrink-0">
      Criar conta
    </BotaoLink>
  );
}

export const TITULO_IMPACTO = "Já coletado pela rede";
