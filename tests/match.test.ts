import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { atualizarExcedente, criarExcedente } from "@/services/excedente.service";
import { atualizarStatusMatch, gerarMatches, processarExpiracoes } from "@/services/match.service";
import { calcularMetricas } from "@/services/metrics.service";
import { criarDoador, criarExcedenteDe, criarInstituicao, limparBanco } from "./fabricas";

beforeEach(limparBanco);
afterAll(() => prisma.$disconnect());

async function cenario(instituicoes: number) {
  const doador = await criarDoador();
  const contas = [];
  for (let i = 0; i < instituicoes; i++) contas.push(await criarInstituicao(i + 1));
  const excedente = await criarExcedenteDe(doador.estabelecimentoId!);
  return { doador, contas, excedente };
}

const statusDos = async (excedenteId: string) =>
  (await prisma.match.findMany({ where: { excedenteId }, orderBy: { posicao: "asc" } })).map(
    (m) => m.status,
  );

describe("convites", () => {
  it("convida três e deixa os demais na fila", async () => {
    const { excedente } = await cenario(5);
    await gerarMatches(excedente.id);
    expect(await statusDos(excedente.id)).toEqual([
      "PENDENTE", "PENDENTE", "PENDENTE", "FILA", "FILA",
    ]);
  });

  it("chamadas simultâneas não duplicam convites", async () => {
    const { excedente } = await cenario(4);
    await Promise.all([1, 2, 3, 4].map(() => gerarMatches(excedente.id)));
    const matches = await prisma.match.findMany({ where: { excedenteId: excedente.id } });
    expect(matches).toHaveLength(4);
    expect(matches.filter((m) => m.status === "PENDENTE")).toHaveLength(3);
  });

  it("ignora quem está fora do raio ou sem capacidade", async () => {
    const { excedente, contas } = await cenario(1);
    await criarInstituicao(30);
    await criarInstituicao(1, 5);
    const matches = await gerarMatches(excedente.id);
    expect(matches.map((m) => m.instituicaoId)).toEqual([contas[0].instituicaoId]);
  });

  it("recusa excedente encerrado", async () => {
    const { excedente } = await cenario(1);
    await prisma.excedente.update({ where: { id: excedente.id }, data: { status: "EXPIRADO" } });
    await expect(gerarMatches(excedente.id)).rejects.toThrow(/encerrado/);
  });
});

describe("dados pessoais", () => {
  it("nenhuma resposta traz hash de senha nem e-mail de outra conta", async () => {
    const { doador, contas } = await cenario(2);
    const criado = await criarExcedente(
      {
        estabelecimentoId: doador.estabelecimentoId!,
        tipoAlimento: "Alface",
        quantidadeKg: 5,
        previstoPara: new Date(Date.now() + 3_600_000).toISOString(),
      },
      doador.id,
    );
    expect(criado.matches).toHaveLength(2);

    const [primeiro] = criado.matches;
    const conta = contas.find((c) => c.instituicaoId === primeiro.instituicaoId)!;
    const confirmado = await atualizarStatusMatch(primeiro.id, "CONFIRMADO", conta.id);
    const concluido = await atualizarStatusMatch(primeiro.id, "CONCLUIDO", conta.id);

    for (const resposta of [criado, confirmado, concluido]) {
      const texto = JSON.stringify(resposta);
      expect(texto).not.toContain("senhaHash");
      expect(texto).not.toContain("hash-secreto");
      expect(texto).not.toContain("@teste.com");
    }
  });
});

describe("ciclo da doação", () => {
  it("só uma instituição confirma quando várias tentam juntas", async () => {
    const { excedente, contas } = await cenario(3);
    const matches = await gerarMatches(excedente.id);
    const resultados = await Promise.allSettled(
      matches.map((m) => atualizarStatusMatch(m.id, "CONFIRMADO", contas[0].id)),
    );
    expect(resultados.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect((await statusDos(excedente.id)).sort()).toEqual(["CANCELADO", "CANCELADO", "CONFIRMADO"]);
  });

  it("concluir grava o impacto no match e coleta o excedente", async () => {
    const { excedente, contas } = await cenario(1);
    const [match] = await gerarMatches(excedente.id);
    await atualizarStatusMatch(match.id, "CONFIRMADO", contas[0].id);
    await atualizarStatusMatch(match.id, "CONCLUIDO", contas[0].id);

    const salvo = await prisma.match.findUniqueOrThrow({
      where: { id: match.id },
      include: { excedente: true },
    });
    expect(salvo.excedente.status).toBe("COLETADO");
    expect(salvo).toMatchObject({ aguaVirtualLitro: 1800, co2EvitadoKg: 5, areaAgricolaM2: 1 });
    expect(await calcularMetricas()).toMatchObject({
      totalKgRecuperados: 10,
      totalCo2EvitadoKg: 5,
      totalAguaVirtualLitro: 1800,
    });
  });

  it("desistir da reserva refaz os convites, sem quem desistiu", async () => {
    const { excedente, contas } = await cenario(3);
    const [match] = await gerarMatches(excedente.id);
    await atualizarStatusMatch(match.id, "CONFIRMADO", contas[0].id);
    await atualizarStatusMatch(match.id, "CANCELADO", contas[0].id);

    const pendentes = await prisma.match.findMany({
      where: { excedenteId: excedente.id, status: "PENDENTE" },
    });
    expect(pendentes).toHaveLength(2);
    expect(pendentes.map((m) => m.instituicaoId)).not.toContain(match.instituicaoId);
    expect(
      (await prisma.excedente.findUniqueOrThrow({ where: { id: excedente.id } })).status,
    ).toBe("DISPONIVEL");
  });

  it("recusar um convite chama a próxima da fila", async () => {
    const { excedente, contas } = await cenario(4);
    const matches = await gerarMatches(excedente.id);
    await atualizarStatusMatch(matches[0].id, "CANCELADO", contas[0].id);
    expect(await statusDos(excedente.id)).toEqual(["CANCELADO", "PENDENTE", "PENDENTE", "PENDENTE"]);
  });

  it("convite vencido expira e promove a fila; sem fila, encerra o excedente", async () => {
    const { excedente } = await cenario(4);
    await gerarMatches(excedente.id);
    const depois = (horas: number) => new Date(Date.now() + horas * 3_600_000);

    await processarExpiracoes(depois(3));
    expect((await statusDos(excedente.id)).filter((s) => s === "PENDENTE")).toHaveLength(1);

    await processarExpiracoes(depois(6));
    expect(
      (await prisma.excedente.findUniqueOrThrow({ where: { id: excedente.id } })).status,
    ).toBe("EXPIRADO");
  });

  it("não deixa editar o excedente depois da reserva", async () => {
    const { excedente, contas, doador } = await cenario(1);
    const [match] = await gerarMatches(excedente.id);
    await atualizarStatusMatch(match.id, "CONFIRMADO", contas[0].id);
    await expect(
      atualizarExcedente(excedente.id, { quantidadeKg: 1 }, doador.id),
    ).rejects.toThrow(/disponível/);
  });
});
