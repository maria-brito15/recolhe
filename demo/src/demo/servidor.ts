import { NextRequest } from "./next-server";
import { ROTAS } from "./rotas";

type Handler = (req: Request, ctx: { params: Promise<Record<string, string>> }) => Promise<Response>;

let pronto: Promise<void> | undefined;

/** Cria o banco na primeira chamada e liga a tarefa que, no servidor, é um agendamento. */
function preparar(): Promise<void> {
  pronto ??= (async () => {
    const { abrirBanco } = await import("./banco");
    await abrirBanco();
    const { processarExpiracoes } = await import("@/services/match.service");
    const expirar = () => processarExpiracoes().catch((e) => console.error("[demo] expiração:", e));
    await expirar();
    setInterval(expirar, 60_000);
  })();
  pronto.catch(() => (pronto = undefined));
  return pronto;
}

function encontrar(caminho: string) {
  const partes = caminho.replace(/\/$/, "").split("/");
  // Trechos fixos vêm antes dos variáveis: /usuarios/novo não pode cair em /usuarios/[id].
  const candidatas = Object.keys(ROTAS).sort((a, b) => a.split("[").length - b.split("[").length);
  for (const rota of candidatas) {
    const molde = rota.split("/");
    if (molde.length !== partes.length) continue;
    const params: Record<string, string> = {};
    const bate = molde.every((trecho, i) => {
      if (!trecho.startsWith("[")) return trecho === partes[i];
      params[trecho.slice(1, -1)] = decodeURIComponent(partes[i]);
      return true;
    });
    if (bate) return { carregar: ROTAS[rota], params };
  }
  return null;
}

const erro = (status: number, mensagem: string) =>
  new Response(JSON.stringify({ erro: mensagem }), { status, headers: { "Content-Type": "application/json" } });

async function responder(req: Request): Promise<Response> {
  await preparar();
  const { default: proxy } = await import("./porteiro");
  const barrada = (await proxy(req as never)) as Response;
  if (barrada.headers.get("x-middleware-next") !== "1") return barrada;

  const rota = encontrar(new URL(req.url).pathname);
  const handler = rota && ((await rota.carregar())[req.method] as Handler | undefined);
  if (!rota || !handler) return erro(rota ? 405 : 404, "Rota não encontrada");
  return handler(req, { params: Promise.resolve(rota.params) });
}

let instalado = false;

export function instalarServidor(): void {
  if (instalado) return;
  instalado = true;
  const fetchDaRede = window.fetch.bind(window);

  window.fetch = async (entrada, init) => {
    const url = new URL(entrada instanceof Request ? entrada.url : String(entrada), location.origin);
    if (url.origin !== location.origin || !url.pathname.startsWith("/api/")) return fetchDaRede(entrada, init);
    try {
      return await responder(entrada instanceof Request ? new NextRequest(entrada, init) : new NextRequest(url, init));
    } catch (e) {
      console.error("[demo] falha no servidor do navegador:", e);
      return erro(500, "A demonstração não conseguiu abrir o banco neste navegador. Recarregue a página.");
    }
  };

  // Um link de download não passa por fetch: busca aqui e entrega o arquivo.
  document.addEventListener(
    "click",
    (evento) => {
      const link = (evento.target as Element | null)?.closest?.("a[download]");
      const href = link?.getAttribute("href");
      if (!href?.startsWith("/api/")) return;
      evento.preventDefault();
      void (async () => {
        const resposta = await window.fetch(href);
        if (!resposta.ok) return;
        const arquivo = document.createElement("a");
        arquivo.href = URL.createObjectURL(await resposta.blob());
        arquivo.download = /filename="([^"]+)"/.exec(resposta.headers.get("Content-Disposition") ?? "")?.[1] ?? "relatorio";
        arquivo.click();
        setTimeout(() => URL.revokeObjectURL(arquivo.href), 10_000);
      })();
    },
    true,
  );
}

export async function entrarNoServidor(credenciais: { email: string; senha: string }) {
  await preparar();
  const { signIn } = await import("@/auth");
  try {
    const sessao = await (signIn as unknown as (c: object) => Promise<unknown>)(credenciais);
    return sessao ? {} : { error: "CredentialsSignin", code: "credentials" };
  } catch (e) {
    const codigo = (e as { code?: string }).code;
    if (codigo !== "muitas_tentativas") throw e;
    return { error: "CredentialsSignin", code: codigo };
  }
}
