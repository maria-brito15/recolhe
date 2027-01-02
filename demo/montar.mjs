// Monta a versão de demonstração (site estático) em .demo/ e a exporta para .demo/out.
// O código do app é copiado sem alterações de regra; só as peças que exigem servidor
// (banco, sessão, cabeçalhos HTTP, envio externo) viram equivalentes do navegador.
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { lerDicionario, traduzir } from "./idiomas/traduzir.mjs";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const alvo = join(raiz, ".demo");
const base = process.env.DEMO_BASE ?? "/recolhe";
const site = process.env.DEMO_SITE ?? "https://maria-brito15.github.io";
const env = {
  ...process.env,
  NEXT_PUBLIC_DEMO_RAIZ: base,
  NEXT_PUBLIC_DEMO_BASE: base,
  NEXT_PUBLIC_DEMO_IDIOMA: "pt",
  NEXT_PUBLIC_APP_URL: `${site}${base}`,
  NEXT_TELEMETRY_DISABLED: "1",
};
const rodar = (...args) => execFileSync("npx", args, { cwd: alvo, stdio: "inherit", env });
const no = (...partes) => join(alvo, ...partes);

/** Troca um trecho e falha se ele não existir: se o app mudar, a montagem avisa em vez de sair errada. */
function trocar(arquivo, ...trocas) {
  let texto = readFileSync(no(arquivo), "utf8");
  for (const [de, para] of trocas) {
    const novo = texto.replaceAll(de, () => para);
    if (novo === texto) throw new Error(`[demo] trecho não encontrado em ${arquivo}: ${de}`);
    texto = novo;
  }
  writeFileSync(no(arquivo), texto);
}

const arquivos = (pasta) =>
  readdirSync(pasta, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? arquivos(join(pasta, e.name)) : [join(pasta, e.name)],
  );

rmSync(alvo, { recursive: true, force: true });
mkdirSync(alvo);
for (const item of ["src", "public", "prisma", "package.json", "postcss.config.mjs"]) {
  cpSync(join(raiz, item), no(item), { recursive: true });
}
cpSync(join(raiz, "demo/src"), no("src"), { recursive: true });
cpSync(join(raiz, "demo/next.config.ts"), no("next.config.ts"));
cpSync(join(raiz, "demo/tsconfig.json"), no("tsconfig.json"));

// As rotas de API deixam de ser rotas do Next e viram módulos chamados pelo servidor do navegador.
renameSync(no("src/app/api"), no("src/rotas"));
rmSync(no("src/instrumentation.ts"));
rmSync(no("src/app/(site)/matches"), { recursive: true });
rmSync(no("src/rotas/auth/[...nextauth]"), { recursive: true });

const rotas = arquivos(no("src/rotas"))
  .filter((a) => a.endsWith("route.ts"))
  .map((a) => relative(no("src/rotas"), dirname(a)).split(sep).join("/"));
writeFileSync(
  no("src/demo/rotas.ts"),
  `export const ROTAS: Record<string, () => Promise<Record<string, unknown>>> = {\n${rotas
    .map((r) => `  "/api/${r}": () => import("@/rotas/${r}/route"),`)
    .join("\n")}\n};\n`,
);

const migracoes = readdirSync(no("prisma/migrations"))
  .filter((n) => existsSync(no("prisma/migrations", n, "migration.sql")))
  .sort()
  .map((n) => readFileSync(no("prisma/migrations", n, "migration.sql"), "utf8"));
writeFileSync(no("src/demo/migracoes.ts"), `export const MIGRACOES: string[] = ${JSON.stringify(migracoes)};\n`);

trocar("prisma/schema.prisma", [
  'provider = "prisma-client-js"',
  'provider = "prisma-client"\n  output = "../src/gerado"\n  runtime = "workerd"\n  moduleFormat = "esm"\n  importFileExtension = ""',
]);
rodar("prisma", "generate", "--schema", "prisma/schema.prisma");
trocar("src/gerado/internal/class.ts", [
  'const { default: module } = await import("./query_compiler_fast_bg.wasm?module")\n    return module',
  "return WebAssembly.compile(await (await fetch(`${process.env.NEXT_PUBLIC_DEMO_RAIZ}/motor/prisma.wasm`)).arrayBuffer())",
]);
mkdirSync(no("public/motor"));
renameSync(no("src/gerado/internal/query_compiler_fast_bg.wasm"), no("public/motor/prisma.wasm"));
for (const nome of ["pglite.wasm", "pglite.data", "initdb.wasm"]) {
  cpSync(join(raiz, "node_modules/@electric-sql/pglite/dist", nome), no("public/motor", nome));
}

cpSync(no("prisma/seed.ts"), no("src/demo/semente.ts"));
trocar(
  "src/demo/semente.ts",
  ['import "dotenv/config";', ""],
  ["../src/lib/", "@/lib/"],
  ['process.env.NODE_ENV === "production"', "false"],
  ["async function main()", "export async function semear()"],
);
const semente = readFileSync(no("src/demo/semente.ts"), "utf8");
writeFileSync(no("src/demo/semente.ts"), semente.slice(0, semente.lastIndexOf("\nmain()")));

// Módulos de servidor por equivalentes do navegador.
const MODULOS = [
  [/(["'])next\/server\1/g, '"@/demo/next-server"'],
  [/(["'])next-auth\/react\1/g, '"@/demo/sessao"'],
  [/(["'])next-auth\/providers\/credentials\1/g, '"@/demo/credenciais"'],
  [/(from )(["'])next-auth\2/g, '$1"@/demo/next-auth"'],
  [/(["'])@prisma\/client\1/g, '"@/gerado/client"'],
  [/(["'])(?:node:)?crypto\1/g, '"@/demo/cripto"'],
  [/(["'])node:dns\/promises\1/g, '"@/demo/rede"'],
  [/(["'])node:net\1/g, '"@/demo/rede"'],
  [/(["'])@\/app\/api\//g, "$1@/rotas/"],
];
for (const arquivo of arquivos(no("src")).filter((a) => /\.tsx?$/.test(a) && !/[\\/](gerado|demo)[\\/]/.test(relative(no(), a)))) {
  const original = readFileSync(arquivo, "utf8");
  const texto = MODULOS.reduce((t, [de, para]) => t.replace(de, para), original);
  if (texto !== original) writeFileSync(arquivo, texto);
}
renameSync(no("src/proxy.ts"), no("src/demo/porteiro.ts"));
trocar("src/lib/webhooks.ts", ["await fetch(", "await entregaSimulada("]);
writeFileSync(
  no("src/lib/webhooks.ts"),
  `import { entregaSimulada } from "@/demo/rede";\n${readFileSync(no("src/lib/webhooks.ts"), "utf8")}`,
);

// Telas que liam a sessão no servidor passam a ler no navegador.
trocar(
  "src/app/(site)/layout.tsx",
  ['import { auth } from "@/auth";', '"use client";\nimport { useSession } from "@/demo/sessao";'],
  ["export default async function", "export default function"],
  ["const session = await auth();", "const { data: session } = useSession();"],
);
for (const arquivo of ["src/app/admin/layout.tsx", "src/app/docs/layout.tsx"]) {
  trocar(
    arquivo,
    ['import { redirect } from "next/navigation";\n', '"use client";\nimport { redirect } from "next/navigation";\n'],
    ['import { auth } from "@/auth";', 'import { useSession } from "@/demo/sessao";'],
    ["export default async function", "export default function"],
    ["const session = await auth();", 'const { data: session, status } = useSession();\n  if (status === "loading") return null;'],
  );
}
trocar(
  "src/app/page.tsx",
  ['import Image from "next/image";', '"use client";\nimport Image from "next/image";'],
  ['import { auth } from "@/auth";', 'import { useSession } from "@/demo/sessao";\nimport { useFetch } from "@/lib/hooks/useFetch";'],
  ['import { calcularMetricas } from "@/services/metrics.service";\n', ""],
  ["export default async function Home() {", "export default function Home() {"],
  [
    "const [session, metricas] = await Promise.all([auth(), buscarMetricas()]);",
    "const { data: session } = useSession();\n  const metricas = comColetas(useFetch<{ metrics: MetricasImpacto }>(\"/api/metrics\").data);",
  ],
  ["/produto/", `${base}/produto/`],
);
const inicio = readFileSync(no("src/app/page.tsx"), "utf8");
writeFileSync(
  no("src/app/page.tsx"),
  inicio.replace(
    /\/\*\* A página inicial não pode cair[\s\S]*?\n}\n/,
    "function comColetas(r: { metrics: MetricasImpacto } | null): MetricasImpacto | null {\n" +
      "  return r && r.metrics.totalMatchesConcluidos > 0 ? r.metrics : null;\n}\n",
  ),
);
for (const arquivo of ["src/app/manifest.ts", "src/app/opengraph-image.tsx"]) {
  writeFileSync(no(arquivo), `${readFileSync(no(arquivo), "utf8")}\nexport const dynamic = "force-static";\n`);
}
trocar("src/app/manifest.ts", ['"/icon.svg"', `"${base}/icon.svg"`], ['"/dashboard"', `"${base}/dashboard/"`]);
// O carimbo vai junto da marca, que fica presa no topo: a demonstração se identifica em toda tela.
trocar("src/components/layout/Logo.tsx", [
  "      ReColhe\n",
  '      <span className="flex flex-col leading-none">\n        ReColhe{" "}\n        <span className="mt-0.5 font-sans text-[13px] font-semibold tracking-normal">demonstração</span>\n      </span>\n',
]);
for (const arquivo of ["app/(auth)/layout.tsx", "components/admin/SidebarAdmin.tsx", "components/layout/Cabecalho.tsx"]) {
  trocar(`src/${arquivo}`, ["ReColhe, página inicial", "ReColhe demonstração, página inicial"]);
}
trocar(
  "src/app/layout.tsx",
  ["| ReColhe", "| ReColhe (demonstração)"],
  ['siteName: "ReColhe"', 'siteName: "ReColhe (demonstração)"'],
  ["const descricao =\n  \"", "const descricao =\n  \"Demonstração com dados fictícios. "],
  ['import { Provedores } from "@/components/Provedores";', 'import { Provedores } from "@/components/Provedores";\nimport { Faixa } from "@/demo/Faixa";'],
  ["<Provedores>{children}</Provedores>", "<Provedores><Faixa />{children}</Provedores>"],
);

// Registros criados no navegador não existem na hora da exportação: o id vai na consulta (?id=).
for (const [pasta, links] of [
  ["src/app/(site)/excedentes", ["src/components/excedentes/CartaoConvite.tsx", "src/components/excedentes/CartaoExcedente.tsx"]],
  ["src/app/admin/webhooks", ["src/app/admin/webhooks/page.tsx"]],
]) {
  renameSync(no(pasta, "[id]"), no(pasta, "ver"));
  const pagina = `${pasta}/ver/page.tsx`;
  const nome = /export default function (\w+)/.exec(readFileSync(no(pagina), "utf8"))[1];
  trocar(
    pagina,
    [`export default function ${nome}({ params }: { params: Promise<{ id: string }> }) {`, `function ${nome}() {`],
    ["const { id } = use(params);", 'const id = useSearchParams().get("id") ?? "";'],
    ['"use client";\n', '"use client";\nimport { Suspense as Espera } from "react";\nimport { useSearchParams } from "next/navigation";\n'],
  );
  writeFileSync(
    no(pagina),
    `${readFileSync(no(pagina), "utf8")}\nexport default function PaginaComId() {\n  return <Espera><${nome} /></Espera>;\n}\n`,
  );
  const rota = pasta.replace("src/app", "").replace("/(site)", "");
  for (const link of links) trocar(link, [`href={\`${rota}/\${`, `href={\`${rota}/ver?id=\${`]);
}

writeFileSync(no("src/app/globals.css"), readFileSync(no("src/app/globals.css"), "utf8").replace('@import "tailwindcss";', '@import "tailwindcss" source("..");'));

rodar("next", "build");
renameSync(no("out"), no("out-pt"));

// Versão em inglês, em /en: os mesmos arquivos, com os textos trocados e um banco só dela.
const fonte = arquivos(no("src")).filter((a) => /\.tsx?$/.test(a));
traduzir(
  fonte.filter((a) => !/[\\/](gerado[\\/].*|demo[\\/](migracoes|cripto|rotas)\.ts|lib[\\/]pdf\.ts|lib[\\/]ai[\\/]gemini\.ts)$/.test(a)),
  lerDicionario(join(raiz, "demo/idiomas/en.txt")),
  [
    /Error$/, // nomes de classes de erro
    /^(Content-|Credentials|userSpaceOnUse|url\(|translate\(|max\(|attachment|Bearer|shrink-0|opacity-50)/,
    /^<span class="marcador|openstreetmap\.org/,
    // Nunca chegam à tela: pedidos à IA, e-mail em HTML (nada é enviado) e avisos de configuração.
    /^(Para o alimento|Você é o motor|Você é um especialista|Estabelecimento: \{0\}|<div style=|O seed é só|Sem fatores ambientais|Resposta da IA|OpenRouteService|OPENROUTE|ORS respondeu|VROOM|validar autorização|ReColhe <nao)/,
  ],
);
for (const arquivo of fonte) {
  const original = readFileSync(arquivo, "utf8");
  const texto = original.replaceAll('"pt-BR"', '"en-GB"').replaceAll('"pt_BR"', '"en_GB"').replaceAll(`"${base}/`, `"${base}/en/`);
  if (texto !== original) writeFileSync(arquivo, texto);
}
trocar("src/app/(site)/previsao/page.tsx", ['placeholder="tomate"', 'placeholder="tomato"']);
trocar("src/lib/rotulos.ts", ['ONG: "ONG"', 'ONG: "Nonprofit"']);
// O alimento é reconhecido pelo nome: sem isto, o impacto e o desenho sairiam errados em inglês.
trocar(
  "src/lib/ai/metricas-ambientais.ts",
  ['"carne",', '"carne", "beef", "meat", "steak",'],
  ['"frango"', '"frango", "chicken"'],
  ['"arroz"', '"arroz", "rice"'],
  ['["tomate"]', '["tomate", "tomato", "tomatoes"]'],
  ['"verdura",', '"verdura", "vegetable", "green", "lettuce", "kale", "cucumber", "pepper", "zucchini", "cabbage",'],
  ['"fruta",', '"fruta", "fruit", "mango", "mangoes", "papaya", "orange", "apple", "watermelon", "pineapple",'],
  ['"batata",', '"batata", "potato", "potatoes", "cassava", "carrot", "beet", "yam",'],
  ['"pao",', '"pao", "bread", "wheat", "flour",'],
  ['"feijao",', '"feijao", "bean", "lentil",'],
  ['"leite",', '"leite", "milk", "yogurt",'],
  ['"ovo"', '"ovo", "egg"'],
);
trocar(
  "src/components/ui/Alimento.tsx",
  ["[/tomate/", "[/tomat/"],
  ["/banana|", "/banana|fruit|mango|papaya|orange|apple|melon|"],
  ["/cenoura|", "/cenoura|carrot|potato|cassava|beet|yam|"],
  ["/p[aã]o|", "/bread|cake|flour|p[aã]o|"],
  ["/verdura|", "/vegetable|greens|lettuce|kale|cabbage|zucchini|cucumber|pepper|verdura|"],
  ["/arroz|", "/rice|beans?|grain|lentil|arroz|"],
);
Object.assign(env, { NEXT_PUBLIC_DEMO_BASE: `${base}/en`, NEXT_PUBLIC_DEMO_IDIOMA: "en", NEXT_PUBLIC_APP_URL: `${site}${base}/en` });
rodar("next", "build");
rmSync(no("out/motor"), { recursive: true });
renameSync(no("out"), no("out-pt/en"));
renameSync(no("out-pt"), no("out"));

// Sem extensão, o GitHub Pages serviria a imagem de compartilhamento como arquivo para baixar.
const saida = no("out");
for (const imagem of arquivos(saida).filter((a) => /opengraph-image[^/.]*$/.test(a))) {
  renameSync(imagem, `${imagem}.png`);
  const nome = imagem.split(sep).pop();
  for (const html of arquivos(saida).filter((a) => a.endsWith(".html"))) {
    writeFileSync(html, readFileSync(html, "utf8").replaceAll(new RegExp(`/${nome}(?=[?"])`, "g"), `/${nome}.png`));
  }
}
writeFileSync(join(saida, ".nojekyll"), "");
console.log(`[demo] pronto em ${relative(raiz, saida)}`);
