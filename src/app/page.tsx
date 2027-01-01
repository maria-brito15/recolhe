import Image from "next/image";
import { auth } from "@/auth";
import { Estatistica } from "@/components/dashboard/Estatistica";
import { Cabecalho } from "@/components/layout/Cabecalho";
import { Rodape } from "@/components/layout/Rodape";
import { BotaoLink } from "@/components/ui/Botao";
import { calcularMetricas } from "@/services/metrics.service";
import type { MetricasImpacto } from "@/types/domain";

const PASSOS = [
  {
    titulo: "Você publica a sobra",
    texto: "Alimento, quantos kg e até que horas dá para buscar. São três campos no celular.",
  },
  {
    titulo: "Três instituições recebem o convite",
    texto: "As mais próximas têm mais chance de vir primeiro, e só entra quem tem espaço para a quantidade.",
  },
  {
    titulo: "Ninguém respondeu? A fila anda",
    texto: "Cada convite vale duas horas. Depois disso, passa sozinho para a próxima instituição.",
  },
  {
    titulo: "Alguém confirma e busca",
    texto: "Os outros convites se encerram na hora, e a coleta entra no seu relatório de impacto.",
  },
];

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
  ["Quanto custa?", "Nada, nem para quem doa nem para quem recebe. O ReColhe é um projeto acadêmico, com o código publicado no GitHub."],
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
        <section className="sobre-cor overflow-hidden bg-tomate text-papel">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pt-12 pb-16 sm:px-6 lg:grid-cols-[7fr_5fr] lg:py-20">
            <div>
              <h1 className="cartaz text-[clamp(4rem,19vw,9.5rem)] text-manteiga lg:text-[clamp(6rem,10.5vw,9.5rem)]">
                <span className="block">Sobrou?</span> Tem quem busque.
              </h1>
              <p className="mt-6 max-w-xl text-xl">
                Publique o que não vendeu. O ReColhe convida cozinhas solidárias, ONGs e bancos de
                alimentos por perto. Quem confirmar primeiro vai buscar.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                {usuario ? (
                  <BotaoLink href="/dashboard" variante="destaque" tamanho="lg">
                    Abrir meu painel
                  </BotaoLink>
                ) : (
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
                )}
              </div>
            </div>
            <ExemploDeEtiqueta />
          </div>
        </section>

        {metricas && (
          <section className="bg-manteiga" aria-labelledby="titulo-impacto">
            <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
              <h2 id="titulo-impacto" className="font-semibold">
                Já coletado pela rede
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

        <section id="como-funciona" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <h2 className="cartaz max-w-3xl text-5xl sm:text-7xl">Da banca à panela no mesmo dia</h2>
          <ol className="mt-12 grid gap-x-12 gap-y-10 md:grid-cols-2">
            {PASSOS.map(({ titulo, texto }, i) => (
              <li key={titulo} className="flex gap-5 border-t-2 border-tinta pt-5">
                <span aria-hidden="true" className="cartaz w-12 shrink-0 text-7xl text-tomate">
                  {i + 1}
                </span>
                <div>
                  <h3 className="font-display text-2xl leading-tight font-bold">{titulo}</h3>
                  <p className="mt-2 text-lg text-tinta-suave">{texto}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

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
          <section className="sobre-cor bg-tomate text-papel">
            <div className="mx-auto flex max-w-6xl flex-col items-start gap-8 px-4 py-16 sm:px-6 sm:py-20 lg:flex-row lg:items-end lg:justify-between">
              <h2 className="cartaz max-w-3xl text-6xl text-manteiga sm:text-8xl">
                O que sobrar hoje pode ser o jantar de alguém.
              </h2>
              <BotaoLink href="/registro" variante="destaque" tamanho="lg" className="shrink-0">
                Criar conta
              </BotaoLink>
            </div>
          </section>
        )}
      </main>
      <Rodape comBarra={!!usuario} />
    </>
  );
}

function ExemploDeEtiqueta() {
  const convites = [
    ["Cozinha solidária", "1,4 km", "Vai buscar"],
    ["ONG", "2,1 km", "Encerrado"],
    ["Banco de alimentos", "4,8 km", "Encerrado"],
  ];
  return (
    <figure className="mx-auto w-full max-w-sm text-tinta lg:rotate-3">
      <div className="etiqueta bg-manteiga px-7 pb-7 [--furo:var(--color-tomate)]">
        <p className="cartaz text-8xl">
          18<span className="ml-1 text-5xl">kg</span>
        </p>
        <p className="mt-3 font-display text-3xl leading-none font-extrabold">Tomate maduro</p>
        <p className="mt-2 font-semibold">Retirar até 18h30</p>
        <ul className="mt-6 divide-y-2 divide-tinta border-y-2 border-tinta">
          {convites.map(([nome, distancia, situacao], i) => (
            <li key={nome} className="flex items-baseline justify-between gap-3 py-2.5">
              <span className={i === 0 ? "font-bold" : ""}>
                {nome}, {distancia}
              </span>
              <span className={i === 0 ? "shrink-0 bg-tinta px-2 py-0.5 font-bold text-manteiga" : "shrink-0"}>
                {situacao}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <figcaption className="mt-3 text-center text-sm text-papel">Exemplo de publicação</figcaption>
    </figure>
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
