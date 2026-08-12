import Link from "next/link";
import { Cabecalho } from "@/components/layout/Cabecalho";
import { Rodape } from "@/components/layout/Rodape";
import { Botao } from "@/components/ui/Botao";
import { Cartao } from "@/components/ui/Cartao";
import { Estatistica } from "@/components/dashboard/Estatistica";
import { buscarComFallback } from "@/lib/server-fetch";
import type { MetricsResponse } from "@/types/api";

const PASSOS = [
  {
    marca: "Sobrou",
    titulo: "O estabelecimento cadastra o excedente",
    texto:
      "Feiras, mercados e produtores lançam o que sobrou: tipo de alimento, quantidade em kg e até quando está bom para retirada.",
  },
  {
    marca: "Cruzou",
    titulo: "O match prioriza quem está por perto",
    texto:
      "Nosso motor de matching dá prioridade a ONGs, bancos de alimentos e cozinhas solidárias mais próximas do excedente.",
  },
  {
    marca: "Chegou",
    titulo: "A instituição confirma e retira",
    texto:
      "A instituição confirma a reserva, coleta o alimento e o excedente vira refeição — com o impacto ambiental registrado.",
  },
];

export default async function Home() {
  const { metrics } = await buscarComFallback<MetricsResponse>("/api/metrics", {
    metrics: {
      totalKgRecuperados: 0,
      totalPessoasBeneficiadas: 0,
      totalCo2EvitadoKg: 0,
      totalMatchesConcluidos: 0,
      totalAguaVirtualLitro: 0,
      totalAreaAgricolaM2: 0,
    },
  });

  return (
    <>
      <Cabecalho />
      <main className="flex-1">
        {/* HERO */}
        <section className="relative overflow-hidden border-b border-linha">
          <div
            className="absolute inset-0 -z-10 opacity-60"
            style={{
              background:
                "radial-gradient(60% 50% at 50% 0%, rgba(111,154,46,0.10), transparent 70%)",
            }}
            aria-hidden="true"
          />
          <div className="mx-auto max-w-6xl px-6 pt-16 pb-20 sm:pt-24 sm:pb-28">
            <div className="anim-subir max-w-3xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-lima/30 bg-lima/10 px-3 py-1 text-xs font-medium text-lima-alta">
                <span className="h-1.5 w-1.5 rounded-full bg-lima-alta anim-pulso" />
                Excedentes disponíveis agora, perto de você
              </span>

              <h1 className="mt-6 font-display text-4xl sm:text-6xl leading-[1.05] tracking-tight text-grafite">
                Antes de virar lixo,
                <br />
                <span className="italic text-lima-alta">vira comida</span> na
                mesa de alguém.
              </h1>

              <p className="mt-6 text-lg text-grafite-suave max-w-xl leading-relaxed">
                A ReColhe conecta o que sobra em feiras, mercados e produtores
                a ONGs, bancos de alimentos e cozinhas solidárias — priorizando
                quem está mais perto, na hora certa.
              </p>

              <div className="mt-9 flex flex-col sm:flex-row gap-3">
                <Link href="/cadastro/estabelecimento">
                  <Botao tamanho="lg" className="w-full sm:w-auto">
                    Tenho excedente para doar
                  </Botao>
                </Link>
                <Link href="/cadastro/instituicao">
                  <Botao variante="secundario" tamanho="lg" className="w-full sm:w-auto">
                    Quero receber alimentos
                  </Botao>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* MÉTRICAS DE IMPACTO */}
        <section className="border-b border-linha">
          <div className="mx-auto max-w-6xl px-6 py-14">
            <p className="text-sm uppercase tracking-widest text-grafite-suave/70 mb-8">
              Impacto acumulado da rede
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-8 sm:gap-6">
              <Estatistica
                valor={metrics.totalKgRecuperados.toLocaleString("pt-BR")}
                sufixo="kg"
                rotulo="Alimento recuperado"
                tom="lima"
              />
              <Estatistica
                valor={metrics.totalPessoasBeneficiadas.toLocaleString("pt-BR")}
                rotulo="Refeições possíveis"
              />
              <Estatistica
                valor={metrics.totalCo2EvitadoKg.toLocaleString("pt-BR")}
                sufixo="kg"
                rotulo="CO₂ evitado"
                tom="ambar"
              />
              <Estatistica
                valor={metrics.totalMatchesConcluidos.toLocaleString("pt-BR")}
                rotulo="Doações concluídas"
              />
            </div>
          </div>
        </section>

        {/* COMO FUNCIONA */}
        <section className="mx-auto max-w-6xl px-6 py-20">
          <div className="max-w-2xl mb-12">
            <h2 className="font-display text-3xl sm:text-4xl tracking-tight">
              Do excedente à mesa, em três passos
            </h2>
          </div>
          <div className="grid sm:grid-cols-3 gap-5">
            {PASSOS.map((passo) => (
              <Cartao key={passo.titulo} etiqueta className="p-6 flex flex-col gap-3">
                <span className="font-display italic text-lima-alta text-sm">
                  {passo.marca}
                </span>
                <h3 className="font-display text-xl leading-snug">{passo.titulo}</h3>
                <p className="text-sm text-grafite-suave leading-relaxed">{passo.texto}</p>
              </Cartao>
            ))}
          </div>
        </section>

        {/* CTA DUPLO */}
        <section className="mx-auto max-w-6xl px-6 pb-24">
          <div className="grid sm:grid-cols-2 gap-5">
            <Cartao className="p-8 flex flex-col gap-4 bg-gradient-to-br from-creme-alto to-creme-alto-2">
              <span className="text-xs uppercase tracking-widest text-lima-alta">
                Estabelecimentos
              </span>
              <h3 className="font-display text-2xl">
                Feira, mercado ou produtor com sobra no fim do dia?
              </h3>
              <p className="text-sm text-grafite-suave leading-relaxed flex-1">
                Cadastre em minutos e deixe que instituições próximas vejam e
                reservem o que você tem disponível.
              </p>
              <Link href="/cadastro/estabelecimento">
                <Botao variante="primario">Cadastrar meu estabelecimento</Botao>
              </Link>
            </Cartao>
            <Cartao className="p-8 flex flex-col gap-4 bg-gradient-to-br from-creme-alto to-creme-alto-2">
              <span className="text-xs uppercase tracking-widest text-ambar-alta">
                Instituições
              </span>
              <h3 className="font-display text-2xl">
                ONG, banco de alimentos ou cozinha solidária?
              </h3>
              <p className="text-sm text-grafite-suave leading-relaxed flex-1">
                Receba alertas de excedentes por perto, ordenados por
                distância, e confirme a retirada com um clique.
              </p>
              <Link href="/cadastro/instituicao">
                <Botao variante="secundario">Cadastrar minha instituição</Botao>
              </Link>
            </Cartao>
          </div>
        </section>
      </main>
      <Rodape />
    </>
  );
}
