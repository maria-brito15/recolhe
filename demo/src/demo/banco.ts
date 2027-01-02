import { PGlite } from "@electric-sql/pglite";
import { PrismaPGlite } from "pglite-prisma-adapter";
import { Buffer } from "buffer";
import { PrismaClient } from "@/gerado/client";
import { MIGRACOES } from "./migracoes";

// Os dados de exemplo mudam com o idioma, então cada um tem o seu banco.
const NOME = process.env.NEXT_PUBLIC_DEMO_IDIOMA === "en" ? "recolhe-demo-en" : "recolhe-demo";
const RAIZ = process.env.NEXT_PUBLIC_DEMO_RAIZ;

let cliente: PrismaClient | undefined;

export function obterPrisma(): PrismaClient {
  if (!cliente) throw new Error("O banco da demonstração ainda não abriu.");
  return cliente;
}

/** Só uma aba pode gravar no banco do navegador. As outras usam um banco só na memória. */
function reservarAba(): Promise<boolean> {
  if (!navigator.locks) return Promise.resolve(false);
  return new Promise((decidir) => {
    void navigator.locks.request(NOME, { ifAvailable: true }, (trava) => {
      decidir(!!trava);
      return trava ? new Promise<void>(() => {}) : undefined;
    });
  });
}

async function baixar(nome: string): Promise<Response> {
  const resposta = await fetch(`${RAIZ}/motor/${nome}`);
  if (!resposta.ok) throw new Error(`Não foi possível baixar ${nome} (${resposta.status})`);
  return resposta;
}

export async function abrirBanco(): Promise<void> {
  Object.assign(globalThis, { Buffer, global: globalThis });
  // O Prisma compara com SharedArrayBuffer, que o navegador só expõe em páginas isoladas.
  globalThis.SharedArrayBuffer ??= class {} as unknown as SharedArrayBufferConstructor;

  const [motor, criador, arquivos, podeGravar] = await Promise.all([
    baixar("pglite.wasm").then(async (r) => WebAssembly.compile(await r.arrayBuffer())),
    baixar("initdb.wasm").then(async (r) => WebAssembly.compile(await r.arrayBuffer())),
    baixar("pglite.data").then((r) => r.blob()),
    reservarAba(),
  ]);
  const pg = await PGlite.create({
    dataDir: podeGravar ? `idb://${NOME}` : undefined,
    pgliteWasmModule: motor,
    initdbWasmModule: criador,
    fsBundle: arquivos,
  });

  // A tabela de controle só existe depois que as migrações e os dados de exemplo entraram por inteiro.
  const { rows } = await pg.query<{ pronta: string | null }>("SELECT to_regclass('demo_pronta')::text AS pronta");
  const novo = rows[0].pronta === null;
  const gravar = pg.syncToFs.bind(pg);
  if (novo) {
    // Durante a carga inicial, grava no disco uma vez só, no fim: são centenas de comandos.
    pg.syncToFs = async () => {};
    await pg.exec("DROP SCHEMA public CASCADE; CREATE SCHEMA public;");
    for (const sql of MIGRACOES) await pg.exec(sql);
    // O PGlite só lê os tipos de lista ao abrir, e as migrações acabaram de criar os do app.
    await pg.refreshArrayTypes();
  }
  cliente = new PrismaClient({ adapter: new PrismaPGlite(pg) });
  if (novo) {
    const { semear } = await import("./semente");
    await semear();
    await pg.exec("CREATE TABLE demo_pronta (em timestamptz DEFAULT now())");
    pg.syncToFs = gravar;
    await gravar();
  }
}

/** Apaga tudo e volta aos dados de exemplo na próxima abertura. */
export async function apagarBanco(): Promise<void> {
  await obterPrisma().$executeRawUnsafe("DROP TABLE IF EXISTS demo_pronta");
}
