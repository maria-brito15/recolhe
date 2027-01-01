import Image from "next/image";
import { auth } from "@/auth";
import { Estatistica } from "@/components/dashboard/Estatistica";
import { Abertura } from "@/components/inicio/Abertura";
import { ChamadaFinal, TITULO_IMPACTO } from "@/components/inicio/Chamadas";
import { Letreiro } from "@/components/inicio/Letreiro";
import { Passos } from "@/components/inicio/Passos";
import { Toldo } from "@/components/inicio/Toldo";
import { Cabecalho } from "@/components/layout/Cabecalho";
import { Rodape } from "@/components/layout/Rodape";
import { BotaoLink } from "@/components/ui/Botao";
import { buscarFatoresLocais } from "@/lib/ai/metricas-ambientais";
import { REFEICOES_POR_KG } from "@/lib/metrics";
import { calcularMetricas } from "@/services/metrics.service";
import type { MetricasImpacto } from "@/types/domain";

/** O que está na banca da abertura. Os fatores são os mesmos do relatório de impacto. */
const BANCA = (
  [
    ["tomate", "Tomate maduro", "Tomate", 18, "Maduro demais pra banca, no ponto pro molho!"],
    ["banana", "Banana", "Banana", 24, "Pintadinha é a mais doce, freguesia!"],
    ["folhas", "Folhas e verduras", "Folhas", 8, "Murcha amanhã, mas hoje vira sopa!"],
    ["pao", "Pão do dia", "Pão", 12, "Pão da manhã, torrada da noite!"],
  ] as const
).map(([desenho, nome, curto, kg, pregao]) => {
  const fatores = buscarFatoresLocais(nome);
  if (!fatores) throw new Error(`Sem fatores ambientais para "${nome}"`);
  return {
    desenho,
    nome,
    curto,
    kg,
    pregao,
    aguaPorKg: fatores.aguaVirtualLitroPorKg,
    co2PorKg: fatores.co2KgPorKg,
    refeicoesPorKg: REFEICOES_POR_KG,
  };
});

const PARA_DOADOR = [
  ["Saiba antes de sobrar", "Com as vendas dos últimos dias, a previsão estima quantos kg vão ficar na banca."],
  ["Nada de ligar para cada ONG", "Publicou, os convites saem. Você é avisado quando alguém confirma."],
  ["Prove o que doou", "Relatório em PDF ou planilha com kg, refeições, água e CO₂e, alinhado aos ODS."],
];

const PARA_INSTITUICAO = [
  ["Só chega o que cabe", "Informe quantos kg vocês recebem por vez. O que passa disso nem vira convite."],
  ["Responda com um toque", "Vamos buscar ou recusar. Quem confirma primeiro fica com a retirada."],
  ["Uma viagem, várias bancas", "As retiradas do dia viram uma rota em ordem, pronta para abrir no mapa."],
];

const PERGUNTAS = [
  ["Quanto custa?", "Nada, nem para quem doa nem para quem recebe. O ReColhe é um projeto pessoal, com o código publicado no GitHub."],
  ["Quem faz o transporte?", "A instituição que confirma o convite vai até o estabelecimento. O ReColhe monta a rota quando há mais de uma parada."],
  ["Como o impacto é calculado?", "Multiplicamos os kg coletados por médias de água, CO₂e e área de cultivo de cada tipo de alimento. São estimativas, não medições."],
];

/** A página inicial não pode cair porque o banco caiu: sem métricas, a faixa só não aparece. */
async function buscarMetricas(): Promise<MetricasImpacto | null> {
  try {
    const metricas = await calcularMetricas();
    return metricas.totalMatchesConcluidos > 0 ? metricas : null;
  } catch (erro) {
    console.error("[home] métricas indisponíveis:", erro);
    return null;
  }
}

export default async function Home() {
  const [session, metricas] = await Promise.all([auth(), buscarMetricas()]);
  const usuario = session?.user;

  return (
    <>
      <Cabecalho usuario={usuario} />
      <main id="conteudo" className="flex-1">
        <Abertura itens={BANCA} logado={!!usuario} />
        <Letreiro />

        {metricas && (
          <section className="bg-papel-2" aria-labelledby="titulo-impacto">
            <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
              <h2 id="titulo-impacto" className="font-semibold">
                {TITULO_IMPACTO}
              </h2>
              <dl className="mt-5 grid grid-cols-2 gap-6 lg:grid-cols-4">
                <Estatistica valor={metricas.totalKgRecuperados} sufixo="kg" rotulo="de alimento" />
                <Estatistica valor={metricas.totalPessoasBeneficiadas} rotulo="refeições possíveis" />
                <Estatistica valor={metricas.totalCo2EvitadoKg} sufixo="kg" rotulo="de CO₂e evitado (estimativa)" />
                <Estatistica valor={metricas.totalMatchesConcluidos} rotulo="coletas concluídas" />
              </dl>
            </div>
          </section>
        )}

        <Passos />

        <Publico
          titulo="Para quem vende"
          cor="bg-manteiga"
          itens={PARA_DOADOR}
          imagem="/produto/previsao.webp"
          alt="Tela de previsão: o sistema estima quantos kg de tomate devem sobrar e oferece publicar o excedente"
          acao={{ href: "/registro?perfil=estabelecimento", texto: "Cadastrar estabelecimento" }}
        />
        <Publico
          titulo="Para quem cozinha"
          cor="bg-papel-3"
          itens={PARA_INSTITUICAO}
          imagem="/produto/rota.webp"
          alt="Tela de rota de coleta: mapa com as paradas numeradas e a lista do que buscar em cada uma"
          acao={{ href: "/registro?perfil=instituicao", texto: "Cadastrar instituição" }}
          invertido
        />

        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <h2 className="cartaz text-5xl sm:text-7xl">Antes de começar</h2>
          <dl className="mt-10 grid gap-x-12 gap-y-8 md:grid-cols-2">
            {PERGUNTAS.map(([pergunta, resposta]) => (
              <div key={pergunta} className="border-t-2 border-tinta pt-4">
                <dt className="font-display text-xl font-bold">{pergunta}</dt>
                <dd className="mt-2 text-lg text-tinta-suave">{resposta}</dd>
              </div>
            ))}
            <div className="border-t-2 border-tinta pt-4">
              <dt className="font-display text-xl font-bold">Doar alimento é permitido?</dt>
              <dd className="mt-2 text-lg text-tinta-suave">
                Sim, seguindo as normas sanitárias. A{" "}
                <a
                  href="https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/l15224.htm"
                  className="font-semibold text-tinta underline underline-offset-4"
                >
                  Lei 15.224, de 2025
                </a>
                , trata da doação a bancos de alimentos e a outras entidades.
              </dd>
            </div>
          </dl>
        </section>

        {!usuario && (
          <section className="sobre-cor overflow-hidden bg-tomate text-papel">
            <Toldo id="toldo-final" />
            <div className="mx-auto flex max-w-6xl flex-col items-start gap-8 px-4 py-16 sm:px-6 sm:py-20 lg:flex-row lg:items-end lg:justify-between">
              <h2 className="cartaz max-w-3xl text-6xl text-manteiga sm:text-8xl">
                A xepa de hoje pode ser o jantar de alguém.
              </h2>
              <ChamadaFinal />
            </div>
          </section>
        )}
      </main>
      <Rodape comBarra={!!usuario} />
    </>
  );
}

function Publico({
  titulo,
  cor,
  itens,
  imagem,
  alt,
  acao,
  invertido = false,
}: {
  titulo: string;
  cor: string;
  itens: string[][];
  imagem: string;
  alt: string;
  acao: { href: string; texto: string };
  invertido?: boolean;
}) {
  return (
    <section className={cor}>
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[7fr_4fr]">
        <div className={invertido ? "lg:order-2" : ""}>
          <h2 className="cartaz text-5xl sm:text-7xl">{titulo}</h2>
          <dl className="mt-8 space-y-6">
            {itens.map(([nome, texto]) => (
              <div key={nome} className="max-w-xl">
                <dt className="font-display text-2xl font-bold">{nome}</dt>
                <dd className="mt-1 text-lg">{texto}</dd>
              </div>
            ))}
          </dl>
          <BotaoLink href={acao.href} tamanho="lg" className="mt-9">
            {acao.texto}
          </BotaoLink>
        </div>
        <Image
          src={imagem}
          alt={alt}
          width={780}
          height={1560}
          sizes="(min-width: 1024px) 340px, 80vw"
          className="mx-auto h-auto w-full max-w-[19rem] rounded-[2rem] border-[6px] border-tinta"
        />
      </div>
    </section>
  );
}
