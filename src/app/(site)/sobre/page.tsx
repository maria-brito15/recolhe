import type { Metadata } from "next";
import { Pagina } from "@/components/ui/Pagina";

export const metadata: Metadata = {
  title: "Sobre",
  description: "Por que o ReColhe existe e como ele decide quem recebe cada excedente.",
};

const DECISOES = [
  [
    "Distância pesa, mas não decide sozinha",
    "A ordem da fila é um sorteio em que quem está mais perto tem mais chance. Assim a mesma instituição não fica sempre na frente.",
  ],
  [
    "O prazo vale para todos",
    "Cada convite dura duas horas. Sem resposta, a próxima da fila é chamada. Quando a fila acaba, o excedente expira.",
  ],
  [
    "A previsão ajuda, não publica",
    "A estimativa de sobra usa o histórico de vendas e o estoque. Quem decide publicar é o estabelecimento.",
  ],
  [
    "Impacto é estimativa",
    "Água, CO₂e e área de cultivo vêm de médias por tipo de alimento, multiplicadas pelos kg coletados.",
  ],
];

const ODS = [
  ["2", "Fome zero", "Levar alimento bom a quem enfrenta insegurança alimentar."],
  ["13", "Ação climática", "Evitar as emissões do alimento que seria descartado."],
];

export default function SobrePage() {
  return (
    <Pagina
      titulo="Excedente é comida sem destino"
      descricao="O ReColhe liga feiras, mercados e produtores a bancos de alimentos, ONGs e cozinhas solidárias. Começou no Hackathon PUC Minas, Desafio ODS 2026, e hoje é um projeto pessoal."
    >
      <section>
        <h2 className="font-display text-3xl font-bold">Como o sistema decide</h2>
        <dl className="mt-6 grid gap-x-12 gap-y-8 md:grid-cols-2">
          {DECISOES.map(([titulo, texto]) => (
            <div key={titulo} className="border-t-2 border-tinta pt-4">
              <dt className="font-display text-xl font-bold">{titulo}</dt>
              <dd className="mt-2 text-tinta-suave">{texto}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mt-16">
        <h2 className="font-display text-3xl font-bold">Objetivos da ONU que guiam o projeto</h2>
        <ul className="mt-6 grid gap-5 sm:grid-cols-2">
          {ODS.map(([numero, titulo, texto]) => (
            <li key={numero} className="etiqueta bg-manteiga px-6 pb-6">
              <p className="cartaz text-7xl">{numero}</p>
              <h3 className="mt-2 font-display text-xl font-bold">{titulo}</h3>
              <p className="mt-1">{texto}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-16">
        <h2 className="font-display text-3xl font-bold">Quem participa</h2>
        <div className="mt-6 grid gap-8 sm:grid-cols-2">
          <div>
            <h3 className="font-semibold">Doam</h3>
            <p className="mt-1 text-tinta-suave">
              Feiras e bancas, supermercados e mercearias, produtores rurais.
            </p>
          </div>
          <div>
            <h3 className="font-semibold">Recebem</h3>
            <p className="mt-1 text-tinta-suave">ONGs, bancos de alimentos e cozinhas solidárias.</p>
          </div>
        </div>
      </section>

      <p className="mt-16">
        Desenvolvido por{" "}
        <a href="https://dudabrito.netlify.app/" className="font-semibold underline underline-offset-4">
          Duda P. Brito
        </a>
        .
      </p>
    </Pagina>
  );
}
