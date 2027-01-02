import type { Metadata } from "next";
import { Pagina } from "@/components/ui/Pagina";
import { Contas } from "@/demo/Contas";
import { Recomecar } from "@/demo/Recomecar";

export const metadata: Metadata = {
  title: "Demonstração",
  description: "Como esta versão do ReColhe funciona sem servidor e o que muda em relação ao sistema completo.",
};

const IGUAL = [
  ["As mesmas telas e regras", "Convites, fila, prazos, permissões, cálculo de impacto e relatórios usam o código do sistema completo."],
  ["Um PostgreSQL de verdade", "O banco roda dentro do navegador, em WebAssembly, com as mesmas tabelas e migrações."],
];

const MUDA = [
  ["Os dados são só seus", "Ficam neste navegador, e cada idioma tem os seus. Quem abrir o site em outro aparelho começa do zero."],
  ["Nada é enviado", "E-mails não saem, e as entregas de webhook são simuladas. O mapa usa imagens do OpenStreetMap."],
  ["Previsão e rota sem serviços externos", "A previsão usa a conta estatística no lugar da IA, e a rota usa distância em linha reta."],
  ["Os prazos correm com a página aberta", "No sistema completo, uma tarefa agendada no servidor encerra os convites vencidos."],
];

function Lista({ itens }: { itens: string[][] }) {
  return (
    <dl className="mt-6 grid gap-x-12 gap-y-8 md:grid-cols-2">
      {itens.map(([titulo, texto]) => (
        <div key={titulo} className="border-t-2 border-tinta pt-4">
          <dt className="font-display text-xl font-bold">{titulo}</dt>
          <dd className="mt-2 text-tinta-suave">{texto}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function DemonstracaoPage() {
  return (
    <Pagina
      titulo="O sistema inteiro, no seu navegador"
      descricao="Manter um servidor e um banco de dados no ar tem custo. Por isso esta versão leva os dois para dentro do navegador: o funcionamento é o mesmo, e dá para usar à vontade."
    >
      <section className="max-w-2xl">
        <h2 className="mb-4 font-display text-3xl font-bold">Escolha um lado</h2>
        <Contas />
        <p className="mt-6">
          Para ver o ciclo todo, publique uma sobra como mercado, saia, entre como ONG e aceite o convite.
        </p>
      </section>
      <section className="mt-16">
        <h2 className="font-display text-3xl font-bold">O que é igual</h2>
        <Lista itens={IGUAL} />
      </section>
      <section className="mt-16">
        <h2 className="font-display text-3xl font-bold">O que muda aqui</h2>
        <Lista itens={MUDA} />
      </section>
      <section className="mt-16">
        <h2 className="mb-4 font-display text-3xl font-bold">Recomeçar</h2>
        <p className="mb-5 max-w-xl">Apaga o que você criou neste navegador e volta aos dados de exemplo.</p>
        <Recomecar />
      </section>
    </Pagina>
  );
}
