import { afterEach, describe, expect, it, vi } from "vitest";
import { buscarFatoresLocais } from "@/lib/ai/metricas-ambientais";
import { linhaCsv } from "@/lib/csv";
import { destinoInterno } from "@/lib/destino";
import { templateMatchPendente } from "@/lib/email-templates";
import { mensagemDeErro } from "@/lib/erro-api";
import { LimiteDeTentativas } from "@/lib/http/limite";
import { encontrarCandidatos } from "@/lib/matching";
import { garantirUrlPublica } from "@/lib/http/ssrf-guard";
import { filtrarWebhooksSchema } from "@/lib/schemas/webhook";
import { enviarWebhook, verificarAssinatura } from "@/lib/webhooks";

afterEach(() => vi.unstubAllGlobals());

describe("fatores ambientais", () => {
  it("reconhece plural, acento e descrição longa", () => {
    const tomate = buscarFatoresLocais("tomate");
    expect(tomate).not.toBeNull();
    expect(buscarFatoresLocais("Tomates fora do padrão estético")).toEqual(tomate);
    expect(buscarFatoresLocais("PÃO francês")).toEqual(buscarFatoresLocais("pães"));
  });

  it("usa a média quando há mais de um alimento", () => {
    const media = buscarFatoresLocais("Arroz e feijão")!;
    expect(media.aguaVirtualLitroPorKg).toBe((2500 + 4000) / 2);
  });

  it("não inventa correspondência", () => {
    expect(buscarFatoresLocais("Refrigerante")).toBeNull();
    expect(buscarFatoresLocais("ovomaltine")).toBeNull();
  });
});

describe("webhook", () => {
  it.each([
    "http://127.0.0.1/", "http://10.0.0.1/", "http://169.254.169.254/latest",
    "http://localhost/", "http://[::1]/", "http://[::]/", "http://[ff02::1]/", "http://[64:ff9b::a00:1]/",
  ])("bloqueia %s", async (url) => {
    await expect(garantirUrlPublica(url)).rejects.toThrow(/bloqueada/);
  });

  it("aceita IP público", async () => {
    await expect(garantirUrlPublica("https://8.8.8.8/hook")).resolves.toBeUndefined();
  });

  it("não segue redirecionamento e assina o corpo", async () => {
    const fetchFalso = vi.fn(async () => new Response(null, { status: 302 }));
    vi.stubGlobal("fetch", fetchFalso);
    const resultado = await enviarWebhook("https://exemplo.com", "{}", "segredo", "1");
    expect(resultado.sucesso).toBe(false);

    const [, opcoes] = fetchFalso.mock.calls[0] as unknown as [string, RequestInit];
    expect(opcoes.redirect).toBe("manual");
    const assinatura = (opcoes.headers as Record<string, string>)["X-ReColhe-Signature"];
    expect(verificarAssinatura("{}", "segredo", assinatura)).toBe(true);
    expect(verificarAssinatura("{ }", "segredo", assinatura)).toBe(false);
  });

  it("filtro ativo=false filtra os inativos", () => {
    expect(filtrarWebhooksSchema.parse({ ativo: "false" }).ativo).toBe(false);
    expect(filtrarWebhooksSchema.parse({}).ativo).toBeUndefined();
  });
});

it("CSV neutraliza fórmulas sem mexer em números negativos", () => {
  expect(linhaCsv(["=1+1", "@x", -5, "a,b"])).toBe(`'=1+1,'@x,-5,"a,b"`);
});

it("limite bloqueia no máximo e libera depois da janela", () => {
  const limite = new LimiteDeTentativas(2, 1000);
  limite.registrar("k", 0);
  expect(limite.excedido("k", 1)).toBe(false);
  limite.registrar("k", 1);
  expect(limite.excedido("k", 2)).toBe(true);
  expect(limite.excedido("outra", 2)).toBe(false);
  expect(limite.excedido("k", 1000)).toBe(false);
});

it("depois do login só redireciona para dentro do site", () => {
  expect(destinoInterno("/rota?x=1")).toBe("/rota?x=1");
  for (const fora of ["https://mal.com", "//mal.com", "/\\mal.com", "/\t/mal.com", "javascript:alert(1)", undefined]) {
    expect(destinoInterno(fora)).toBe("/dashboard");
  }
});

it("e-mail escapa o que os usuários digitam e aponta para o convite", () => {
  const { html } = templateMatchPendente({
    destinatarioNome: "<img src=x>",
    tipoAlimento: '<a href="http://mal.com">clique</a>',
    quantidadeKg: 2,
    estabelecimentoNome: "Feira & Cia",
    matchId: "abc",
  });
  expect(html).not.toContain("<img");
  expect(html).not.toContain('href="http://mal.com"');
  expect(html).toContain("Feira &amp; Cia");
  expect(html).toContain("/matches/abc");
});

it("mostra o motivo do erro da API, não só 'Dados inválidos'", () => {
  expect(
    mensagemDeErro({ erro: "Dados inválidos", detalhes: { fieldErrors: { senha: ["Curta demais"] } } }),
  ).toBe("Curta demais");
  expect(mensagemDeErro({ erro: "Este email já está cadastrado." })).toMatch(/cadastrado/);
  expect(mensagemDeErro(null)).toBeTruthy();
});

it("sorteio da fila: a chance de ser a primeira é proporcional ao peso (exemplo do README)", () => {
  // Gerador fixo (mulberry32): o teste é estatístico, mas dá sempre o mesmo resultado.
  let semente = 42;
  const aleatorio = vi.spyOn(Math, "random").mockImplementation(() => {
    semente = (semente + 0x6d2b79f5) | 0;
    let t = Math.imul(semente ^ (semente >>> 15), 1 | semente);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  });
  const instituicoes = [1, 3, 8].map((km) => ({
    id: String(km),
    nome: `${km} km`,
    tipo: "ONG" as const,
    latitude: km / 111.195,
    longitude: 0,
    capacidadeKg: null,
    criadoEm: new Date(),
  }));

  const sorteios = 20_000;
  const vitorias: Record<string, number> = { "1": 0, "3": 0, "8": 0 };
  for (let i = 0; i < sorteios; i++) {
    const [primeira] = encontrarCandidatos({ latitude: 0, longitude: 0, quantidadeKg: 1 }, instituicoes);
    vitorias[primeira.instituicao.id]++;
  }
  aleatorio.mockRestore();

  expect(Math.abs(vitorias["1"] / sorteios - 0.623)).toBeLessThan(0.015);
  expect(Math.abs(vitorias["3"] / sorteios - 0.267)).toBeLessThan(0.015);
  expect(Math.abs(vitorias["8"] / sorteios - 0.11)).toBeLessThan(0.015);
});
