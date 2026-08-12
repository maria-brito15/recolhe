import { Cartao } from "@/components/ui/Cartao";
import { Abas } from "@/components/ui/Abas";
import { CartaoMembro, type MembroEquipe } from "@/components/sobre/CartaoMembro";

const PRINCIPIOS = [
  {
    titulo: "Distância pesa mais",
    texto:
      "Quanto mais perto do excedente, maior a chance de a instituição ficar à frente na fila — sem depender só da sorte, mas também sem travar tudo numa única instituição.",
  },
  {
    titulo: "Prazo é respeitado",
    texto:
      "Todo excedente tem um horário-limite. Passado esse prazo, ele expira e sai da fila automaticamente.",
  },
  {
    titulo: "Impacto é medido",
    texto:
      "Cada doação concluída soma kg recuperados, CO₂ evitado, água virtual poupada e área agrícola preservada.",
  },
];

const DIFERENCIAIS = [
  {
    numero: "01",
    titulo: "Previsão, não só anúncio",
    texto:
      "Enquanto plataformas tradicionais só publicam doações depois que elas já sobraram, o ReColhe usa modelos de IA sobre histórico de vendas, sazonalidade e comportamento de consumo para antecipar excedentes antes que aconteçam.",
  },
  {
    numero: "02",
    titulo: "Logística inteligente",
    texto:
      "Otimização de rotas de coleta reduz custo e tempo de deslocamento entre estabelecimentos e instituições, tornando a doação viável mesmo em operações de pequena escala.",
  },
  {
    numero: "03",
    titulo: "Impacto em tempo real",
    texto:
      "Um painel de indicadores mostra kg recuperados, refeições possíveis e CO₂ evitado à medida que as doações acontecem — dado concreto para empresas, instituições e poder público decidirem com base em evidência.",
  },
];

const ODS = [
  {
    numero: "2",
    tipo: "ODS primário",
    titulo: "Fome Zero e Agricultura Sustentável",
    texto:
      "O núcleo do ReColhe: redistribuir alimentos que seriam descartados para quem enfrenta insegurança alimentar, através de bancos de alimentos, ONGs e cozinhas solidárias.",
  },
  {
    numero: "13",
    tipo: "ODS secundário",
    titulo: "Ação Contra a Mudança Global do Clima",
    texto:
      "Cada kg de alimento que não vira resíduo é emissão de gases de efeito estufa evitada — o ReColhe estima e comunica esse impacto ambiental a cada doação concluída.",
  },
];

// Substitua pelos dados reais da equipe.
const EQUIPE: MembroEquipe[] = [
  { nome: "Integrante 1", papel: "Função no time", iniciais: "I1" },
  { nome: "Integrante 2", papel: "Função no time", iniciais: "I2" },
  { nome: "Integrante 3", papel: "Função no time", iniciais: "I3" },
  { nome: "Integrante 4", papel: "Função no time", iniciais: "I4" },
  { nome: "Integrante 5", papel: "Função no time", iniciais: "I5" },
];

function ConteudoProjeto() {
  return (
    <div>
      <span className="text-xs uppercase tracking-widest text-lima-alta">
        Hackathon PUC Minas — Desafio ODS 2026
      </span>
      <h1 className="mt-3 font-display text-4xl sm:text-5xl tracking-tight leading-tight">
        Excedente não é lixo.
        <br />
        <span className="italic text-grafite-suave">É comida que ainda não achou destino.</span>
      </h1>

      <p className="mt-8 text-lg text-grafite-suave leading-relaxed max-w-2xl">
        O <strong className="text-grafite font-semibold">ReColhe</strong> é uma
        plataforma inteligente que utiliza inteligência artificial para prever
        excedentes de alimentos em feiras livres, supermercados e produtores
        locais antes que sejam descartados. A solução conecta automaticamente
        esses alimentos a bancos de alimentos, ONGs, cozinhas solidárias e
        instituições sociais próximas, otimizando a logística de coleta e
        distribuição — e gera métricas de impacto ambiental e social a cada
        doação concluída.
      </p>

      {/* ODS */}
      <div className="mt-14 grid sm:grid-cols-2 gap-5">
        {ODS.map((o) => (
          <Cartao key={o.numero} etiqueta className="p-6 flex flex-col gap-2">
            <div className="flex items-center gap-3">
              <span className="font-display text-3xl font-semibold text-lima-alta">
                {o.numero}
              </span>
              <span className="text-xs uppercase tracking-widest text-grafite-suave">
                {o.tipo}
              </span>
            </div>
            <h3 className="font-display text-lg leading-snug">{o.titulo}</h3>
            <p className="text-sm text-grafite-suave leading-relaxed">{o.texto}</p>
          </Cartao>
        ))}
      </div>

      {/* Diferencial */}
      <div className="mt-16">
        <h2 className="font-display text-2xl sm:text-3xl tracking-tight">
          Por que o ReColhe é diferente
        </h2>
        <p className="mt-2 text-grafite-suave max-w-2xl">
          Ao contrário das plataformas que só anunciam doações depois que o
          desperdício já aconteceu, o ReColhe atua de forma preditiva.
        </p>

        <div className="mt-8 grid sm:grid-cols-3 gap-5">
          {DIFERENCIAIS.map((d) => (
            <Cartao key={d.numero} className="p-6 flex flex-col gap-2">
              <span className="tipo-num text-sm text-ambar-alta font-medium">{d.numero}</span>
              <h3 className="font-display text-lg leading-snug">{d.titulo}</h3>
              <p className="text-sm text-grafite-suave leading-relaxed">{d.texto}</p>
            </Cartao>
          ))}
        </div>
      </div>

      {/* Motivo de escolha */}
      <div className="mt-16 rounded-2xl bg-gradient-to-br from-lima-clara to-creme-alto border border-linha p-8 sm:p-10">
        <span className="text-xs uppercase tracking-widest text-lima-escura">
          Por que o ReColhe
        </span>
        <p className="mt-3 text-lg text-grafite leading-relaxed max-w-2xl">
          Uma solução tecnológica escalável e aplicável em qualquer município,
          que combina inteligência artificial, análise de dados e logística
          inteligente para enfrentar, ao mesmo tempo, dois desafios globais:{" "}
          <strong className="font-semibold">o desperdício de alimentos</strong> e{" "}
          <strong className="font-semibold">a insegurança alimentar</strong>. Um
          modelo que promove benefícios sociais e ambientais mensuráveis e
          fortalece a colaboração entre setor privado e organizações sociais.
        </p>
      </div>

      {/* Princípios de funcionamento */}
      <div className="mt-16">
        <h2 className="font-display text-2xl tracking-tight">Como o sistema decide</h2>
        <div className="mt-6 grid sm:grid-cols-3 gap-5">
          {PRINCIPIOS.map((p) => (
            <Cartao key={p.titulo} etiqueta className="p-6 flex flex-col gap-2">
              <h3 className="font-display text-lg">{p.titulo}</h3>
              <p className="text-sm text-grafite-suave leading-relaxed">{p.texto}</p>
            </Cartao>
          ))}
        </div>
      </div>

      {/* Tipos de participante */}
      <div className="mt-16 border-t border-linha pt-10">
        <h2 className="font-display text-2xl">Como classificamos quem participa</h2>
        <div className="mt-6 grid sm:grid-cols-2 gap-8 text-sm text-grafite-suave">
          <div>
            <p className="text-grafite font-medium mb-2">Estabelecimentos</p>
            <ul className="space-y-1.5">
              <li><span className="text-lima-alta">Feira</span> — bancas e feiras livres</li>
              <li><span className="text-lima-alta">Mercado</span> — supermercados e mercearias</li>
              <li><span className="text-lima-alta">Produtor</span> — produção rural e agrícola</li>
            </ul>
          </div>
          <div>
            <p className="text-grafite font-medium mb-2">Instituições</p>
            <ul className="space-y-1.5">
              <li><span className="text-ambar-alta">ONG</span> — organizações não governamentais</li>
              <li><span className="text-ambar-alta">Banco de alimentos</span> — armazenamento e redistribuição</li>
              <li><span className="text-ambar-alta">Cozinha solidária</span> — preparo de refeições</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

function ConteudoEquipe() {
  return (
    <div>
      <span className="text-xs uppercase tracking-widest text-ambar-alta">Quem construiu</span>
      <h2 className="mt-3 font-display text-3xl sm:text-4xl tracking-tight">
        A equipe por trás do ReColhe
      </h2>
      <p className="mt-4 text-grafite-suave max-w-2xl leading-relaxed">
        Cinco pessoas, um objetivo em comum: usar tecnologia para reduzir o
        desperdício de alimentos e aproximar quem tem excedente de quem
        precisa dele.
      </p>

      <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {EQUIPE.map((membro, i) => (
          <CartaoMembro key={membro.nome} membro={membro} indice={i} />
        ))}
      </div>
    </div>
  );
}

export default function SobrePage() {
  return (
    <div className="mx-auto max-w-4xl px-6 py-16 sm:py-24">
      <Abas
        abas={[
          { id: "projeto", rotulo: "O projeto", conteudo: <ConteudoProjeto /> },
          { id: "equipe", rotulo: "Equipe", conteudo: <ConteudoEquipe /> },
        ]}
      />
    </div>
  );
}
