// services/ods-report.service.ts

import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { estimarFatoresAmbientais } from "@/lib/ai/metricas-ambientais";
import { estimarPessoasBeneficiadas } from "@/lib/metrics";
import { blocoCsv, montarArquivoCsv } from "@/lib/csv";
import { DocumentoPdf } from "@/lib/pdf";
import type { RelatorioOdsInput } from "@/lib/schemas/relatorio-ods";

export interface EscopoRelatorioOds {
  instituicaoId?: string;
  estabelecimentoId?: string;
}

interface ImpactoAgregado {
  totalKgRecuperados: number;
  totalMatchesConcluidos: number;
  totalPessoasBeneficiadas: number;
  totalCo2EvitadoKg: number;
  totalAguaVirtualLitro: number;
  totalAreaAgricolaM2: number;
  totalDoadores: number;
  totalInstituicoesAtendidas: number;
}

export interface MetricaOds {
  rotulo: string;
  valor: number;
  unidade: string;
}

export interface ItemOds {
  numero: number;
  titulo: string;
  descricao: string;
  metricas: MetricaOds[];
}

export interface LinhaAgrupada {
  chave: string;
  nome: string;
  tipo?: string;
  quantidadeKg: number;
  matches: number;
}

export interface RelatorioOds {
  geradoEm: string;
  periodo: { de: string | null; ate: string | null };
  escopo: EscopoRelatorioOds;
  totais: ImpactoAgregado;
  ods: ItemOds[];
  porTipoAlimento: {
    tipoAlimento: string;
    quantidadeKg: number;
    ocorrencias: number;
  }[];
  porInstituicao: LinhaAgrupada[];
  porEstabelecimento: LinhaAgrupada[];
}

type MatchComRelacoes = Prisma.MatchGetPayload<{
  include: {
    excedente: { include: { estabelecimento: true } };
    instituicao: true;
  };
}>;

type FatoresAmbientaisCache = Map<
  string,
  {
    aguaVirtualLitroPorKg: number;
    co2KgPorKg: number;
    areaAgricolaM2PorKg: number;
  }
>;

/**
 * Preenche o cache de fatores ambientais para todos os tipos de alimento
 * únicos presentes nos matches, ANTES do loop principal de agregação.
 *
 * Isso evita que `calcularImpactoMatch` dispare chamadas de IA
 * (estimarFatoresAmbientais) uma de cada vez dentro de um loop sequencial:
 * um relatório com muitos tipos de alimento fora da base local ficaria
 * lento (uma chamada de IA após a outra) e mais sujeito a estourar timeout
 * em ambientes serverless. Aqui resolvemos os tipos únicos em lotes
 * pequenos e paralelos — rápido, mas sem disparar dezenas de requisições
 * simultâneas contra a API de IA de uma vez (o que poderia esbarrar em
 * rate limit do provedor).
 */
async function prePopularCacheFatores(
  matches: MatchComRelacoes[],
  cache: FatoresAmbientaisCache,
): Promise<void> {
  const tiposUnicos = new Set<string>();
  for (const match of matches) {
    // Só precisamos calcular via IA se o match não já tiver os valores
    // persistidos (mesma condição usada em calcularImpactoMatch).
    const jaTemValores =
      match.aguaVirtualLitro != null &&
      match.co2EvitadoKg != null &&
      match.areaAgricolaM2 != null;
    if (jaTemValores) continue;

    const tipoAlimento = match.excedente?.tipoAlimento ?? "";
    tiposUnicos.add(tipoAlimento.toLowerCase().trim());
  }

  const TAMANHO_LOTE = 5;
  const tipos = Array.from(tiposUnicos);

  for (let i = 0; i < tipos.length; i += TAMANHO_LOTE) {
    const lote = tipos.slice(i, i + TAMANHO_LOTE);
    const resultados = await Promise.allSettled(
      lote.map((chaveCache) => estimarFatoresAmbientais(chaveCache)),
    );

    lote.forEach((chaveCache, indice) => {
      const resultado = resultados[indice];
      if (resultado.status === "fulfilled") {
        cache.set(chaveCache, resultado.value);
      }
      // Em caso de falha (`rejected`), simplesmente não populamos o cache
      // para esse tipo; calcularImpactoMatch vai tentar de novo
      // individualmente (mesmo comportamento de antes desta otimização,
      // só que como fallback em vez de caminho principal).
    });
  }
}

async function calcularImpactoMatch(
  match: MatchComRelacoes,
  cache: FatoresAmbientaisCache,
) {
  const quantidadeKg = match.excedente?.quantidadeKg ?? 0;

  if (
    match.aguaVirtualLitro != null &&
    match.co2EvitadoKg != null &&
    match.areaAgricolaM2 != null
  ) {
    return {
      aguaVirtualLitro: match.aguaVirtualLitro,
      co2EvitadoKg: match.co2EvitadoKg,
      areaAgricolaM2: match.areaAgricolaM2,
    };
  }

  const tipoAlimento = match.excedente?.tipoAlimento ?? "";
  const chaveCache = tipoAlimento.toLowerCase().trim();
  let fatores = cache.get(chaveCache);
  if (!fatores) {
    fatores = await estimarFatoresAmbientais(tipoAlimento);
    cache.set(chaveCache, fatores);
  }

  return {
    aguaVirtualLitro:
      match.aguaVirtualLitro ??
      Number((quantidadeKg * fatores.aguaVirtualLitroPorKg).toFixed(2)),
    co2EvitadoKg:
      match.co2EvitadoKg ??
      Number((quantidadeKg * fatores.co2KgPorKg).toFixed(2)),
    areaAgricolaM2:
      match.areaAgricolaM2 ??
      Number((quantidadeKg * fatores.areaAgricolaM2PorKg).toFixed(2)),
  };
}

export async function gerarRelatorioOds(
  filtros: Pick<
    RelatorioOdsInput,
    "dataDe" | "dataAte" | "instituicaoId" | "estabelecimentoId"
  >,
  escopo: EscopoRelatorioOds = {},
): Promise<RelatorioOds> {
  const instituicaoIdEfetiva = escopo.instituicaoId ?? filtros.instituicaoId;
  const estabelecimentoIdEfetivo =
    escopo.estabelecimentoId ?? filtros.estabelecimentoId;

  const where: Prisma.MatchWhereInput = {
    status: "CONCLUIDO",
    ...(instituicaoIdEfetiva && { instituicaoId: instituicaoIdEfetiva }),
    ...(estabelecimentoIdEfetivo && {
      excedente: { estabelecimentoId: estabelecimentoIdEfetivo },
    }),
    ...((filtros.dataDe || filtros.dataAte) && {
      criadoEm: {
        ...(filtros.dataDe && { gte: new Date(filtros.dataDe) }),
        ...(filtros.dataAte && { lte: new Date(filtros.dataAte) }),
      },
    }),
  };

  const matches = await prisma.match.findMany({
    where,
    include: {
      excedente: { include: { estabelecimento: true } },
      instituicao: true,
    },
    orderBy: { criadoEm: "asc" },
  });

  const cacheFatores: FatoresAmbientaisCache = new Map();
  await prePopularCacheFatores(matches, cacheFatores);

  const totais: ImpactoAgregado = {
    totalKgRecuperados: 0,
    totalMatchesConcluidos: matches.length,
    totalPessoasBeneficiadas: 0,
    totalCo2EvitadoKg: 0,
    totalAguaVirtualLitro: 0,
    totalAreaAgricolaM2: 0,
    totalDoadores: 0,
    totalInstituicoesAtendidas: 0,
  };

  const porTipoAlimentoMapa = new Map<
    string,
    { quantidadeKg: number; ocorrencias: number }
  >();
  const porInstituicaoMapa = new Map<string, LinhaAgrupada>();
  const porEstabelecimentoMapa = new Map<string, LinhaAgrupada>();
  const doadoresUnicos = new Set<string>();
  const instituicoesUnicas = new Set<string>();

  for (const match of matches) {
    const quantidadeKg = match.excedente?.quantidadeKg ?? 0;
    const impacto = await calcularImpactoMatch(match, cacheFatores);

    totais.totalKgRecuperados += quantidadeKg;
    totais.totalCo2EvitadoKg += impacto.co2EvitadoKg;
    totais.totalAguaVirtualLitro += impacto.aguaVirtualLitro;
    totais.totalAreaAgricolaM2 += impacto.areaAgricolaM2;

    const tipoAlimento = match.excedente?.tipoAlimento ?? "Não informado";
    const registroTipo = porTipoAlimentoMapa.get(tipoAlimento) ?? {
      quantidadeKg: 0,
      ocorrencias: 0,
    };
    registroTipo.quantidadeKg += quantidadeKg;
    registroTipo.ocorrencias += 1;
    porTipoAlimentoMapa.set(tipoAlimento, registroTipo);

    if (match.instituicao) {
      instituicoesUnicas.add(match.instituicao.id);
      const registroInst = porInstituicaoMapa.get(match.instituicao.id) ?? {
        chave: match.instituicao.id,
        nome: match.instituicao.nome,
        tipo: match.instituicao.tipo,
        quantidadeKg: 0,
        matches: 0,
      };
      registroInst.quantidadeKg += quantidadeKg;
      registroInst.matches += 1;
      porInstituicaoMapa.set(match.instituicao.id, registroInst);
    }

    const estabelecimento = match.excedente?.estabelecimento;
    if (estabelecimento) {
      doadoresUnicos.add(estabelecimento.id);
      const registroEst = porEstabelecimentoMapa.get(estabelecimento.id) ?? {
        chave: estabelecimento.id,
        nome: estabelecimento.nome,
        tipo: estabelecimento.tipo,
        quantidadeKg: 0,
        matches: 0,
      };
      registroEst.quantidadeKg += quantidadeKg;
      registroEst.matches += 1;
      porEstabelecimentoMapa.set(estabelecimento.id, registroEst);
    }
  }

  totais.totalPessoasBeneficiadas = estimarPessoasBeneficiadas(
    totais.totalKgRecuperados,
  );
  totais.totalDoadores = doadoresUnicos.size;
  totais.totalInstituicoesAtendidas = instituicoesUnicas.size;
  totais.totalKgRecuperados = Number(totais.totalKgRecuperados.toFixed(2));
  totais.totalCo2EvitadoKg = Number(totais.totalCo2EvitadoKg.toFixed(2));
  totais.totalAguaVirtualLitro = Number(
    totais.totalAguaVirtualLitro.toFixed(2),
  );
  totais.totalAreaAgricolaM2 = Number(totais.totalAreaAgricolaM2.toFixed(2));

  const porTipoAlimento = Array.from(porTipoAlimentoMapa.entries())
    .map(([tipoAlimento, dados]) => ({
      tipoAlimento,
      quantidadeKg: Number(dados.quantidadeKg.toFixed(2)),
      ocorrencias: dados.ocorrencias,
    }))
    .sort((a, b) => b.quantidadeKg - a.quantidadeKg);

  const porInstituicao = Array.from(porInstituicaoMapa.values())
    .map((linha) => ({
      ...linha,
      quantidadeKg: Number(linha.quantidadeKg.toFixed(2)),
    }))
    .sort((a, b) => b.quantidadeKg - a.quantidadeKg);

  const porEstabelecimento = Array.from(porEstabelecimentoMapa.values())
    .map((linha) => ({
      ...linha,
      quantidadeKg: Number(linha.quantidadeKg.toFixed(2)),
    }))
    .sort((a, b) => b.quantidadeKg - a.quantidadeKg);

  return {
    geradoEm: new Date().toISOString(),
    periodo: { de: filtros.dataDe ?? null, ate: filtros.dataAte ?? null },
    escopo: {
      instituicaoId: instituicaoIdEfetiva,
      estabelecimentoId: estabelecimentoIdEfetivo,
    },
    totais,
    ods: montarItensOds(totais),
    porTipoAlimento,
    porInstituicao,
    porEstabelecimento,
  };
}

function montarItensOds(totais: ImpactoAgregado): ItemOds[] {
  return [
    {
      numero: 2,
      titulo: "ODS 2 – Fome Zero e Agricultura Sustentável",
      descricao:
        "Alimentos que seriam descartados foram redistribuídos a instituições que atendem pessoas em situação de insegurança alimentar.",
      metricas: [
        {
          rotulo: "Alimento redistribuído",
          valor: totais.totalKgRecuperados,
          unidade: "kg",
        },
        {
          rotulo: "Pessoas beneficiadas (estimativa)",
          valor: totais.totalPessoasBeneficiadas,
          unidade: "pessoas",
        },
        {
          rotulo: "Doações concluídas",
          valor: totais.totalMatchesConcluidos,
          unidade: "matches",
        },
      ],
    },
    {
      numero: 12,
      titulo: "ODS 12 – Consumo e Produção Responsáveis",
      descricao:
        "Redução do desperdício de alimentos ao longo da cadeia, aproveitando excedentes de estabelecimentos parceiros.",
      metricas: [
        {
          rotulo: "Excedente desviado do descarte",
          valor: totais.totalKgRecuperados,
          unidade: "kg",
        },
        {
          rotulo: "Área agrícola poupada (estimativa)",
          valor: totais.totalAreaAgricolaM2,
          unidade: "m²",
        },
        {
          rotulo: "Estabelecimentos doadores envolvidos",
          valor: totais.totalDoadores,
          unidade: "estabelecimentos",
        },
      ],
    },
    {
      numero: 13,
      titulo: "ODS 13 – Ação Contra a Mudança Global do Clima",
      descricao:
        "Emissões de gases de efeito estufa evitadas ao impedir que os alimentos fossem descartados e decompostos como resíduo.",
      metricas: [
        {
          rotulo: "CO2e evitado (estimativa)",
          valor: totais.totalCo2EvitadoKg,
          unidade: "kg",
        },
      ],
    },
    {
      numero: 6,
      titulo: "ODS 6 – Água Potável e Saneamento",
      descricao:
        "Preservação da água virtual embutida na produção dos alimentos que deixaram de ser desperdiçados.",
      metricas: [
        {
          rotulo: "Água virtual preservada (estimativa)",
          valor: totais.totalAguaVirtualLitro,
          unidade: "litros",
        },
      ],
    },
    {
      numero: 17,
      titulo: "ODS 17 – Parcerias e Meios de Implementação",
      descricao:
        "Fortalecimento da rede de colaboração entre estabelecimentos doadores e instituições receptoras.",
      metricas: [
        {
          rotulo: "Instituições atendidas",
          valor: totais.totalInstituicoesAtendidas,
          unidade: "instituições",
        },
        {
          rotulo: "Estabelecimentos parceiros",
          valor: totais.totalDoadores,
          unidade: "estabelecimentos",
        },
      ],
    },
  ];
}

export function gerarCsvRelatorioOds(relatorio: RelatorioOds): string {
  const blocos: string[] = [];

  blocos.push(
    blocoCsv(
      "Resumo",
      ["Métrica", "Valor"],
      [
        ["Gerado em", relatorio.geradoEm],
        ["Período - de", relatorio.periodo.de ?? "—"],
        ["Período - até", relatorio.periodo.ate ?? "—"],
        ["Total kg recuperados", relatorio.totais.totalKgRecuperados],
        ["Total matches concluídos", relatorio.totais.totalMatchesConcluidos],
        [
          "Pessoas beneficiadas (estimativa)",
          relatorio.totais.totalPessoasBeneficiadas,
        ],
        ["CO2e evitado (kg)", relatorio.totais.totalCo2EvitadoKg],
        [
          "Água virtual preservada (litros)",
          relatorio.totais.totalAguaVirtualLitro,
        ],
        ["Área agrícola poupada (m²)", relatorio.totais.totalAreaAgricolaM2],
        ["Estabelecimentos doadores", relatorio.totais.totalDoadores],
        ["Instituições atendidas", relatorio.totais.totalInstituicoesAtendidas],
      ],
    ),
  );

  blocos.push(
    blocoCsv(
      "Impacto por ODS",
      ["ODS", "Métrica", "Valor", "Unidade"],
      relatorio.ods.flatMap((item) =>
        item.metricas.map((m) => [
          `ODS ${item.numero}`,
          m.rotulo,
          m.valor,
          m.unidade,
        ]),
      ),
    ),
  );

  blocos.push(
    blocoCsv(
      "Por tipo de alimento",
      ["Tipo de alimento", "Quantidade (kg)", "Ocorrências"],
      relatorio.porTipoAlimento.map((l) => [
        l.tipoAlimento,
        l.quantidadeKg,
        l.ocorrencias,
      ]),
    ),
  );

  blocos.push(
    blocoCsv(
      "Por instituição",
      ["Instituição", "Tipo", "Quantidade (kg)", "Matches"],
      relatorio.porInstituicao.map((l) => [
        l.nome,
        l.tipo ?? "",
        l.quantidadeKg,
        l.matches,
      ]),
    ),
  );

  blocos.push(
    blocoCsv(
      "Por estabelecimento doador",
      ["Estabelecimento", "Tipo", "Quantidade (kg)", "Matches"],
      relatorio.porEstabelecimento.map((l) => [
        l.nome,
        l.tipo ?? "",
        l.quantidadeKg,
        l.matches,
      ]),
    ),
  );

  return montarArquivoCsv(blocos);
}

export function gerarPdfRelatorioOds(relatorio: RelatorioOds): Buffer {
  const doc = new DocumentoPdf();

  doc.titulo("Relatório de Impacto ODS");
  doc.subtitulo(formatarPeriodo(relatorio.periodo));
  doc.paragrafo(`Gerado em ${formatarDataHora(relatorio.geradoEm)}`);
  doc.espaco(10);

  doc.subtitulo("Resumo consolidado");
  doc.tabela(
    [
      { rotulo: "Métrica", largura: 320 },
      { rotulo: "Valor", largura: 150, alinhamento: "direita" },
    ],
    [
      ["Alimento recuperado (kg)", relatorio.totais.totalKgRecuperados],
      ["Matches concluídos", relatorio.totais.totalMatchesConcluidos],
      [
        "Pessoas beneficiadas (estimativa)",
        relatorio.totais.totalPessoasBeneficiadas,
      ],
      ["CO2e evitado (kg)", relatorio.totais.totalCo2EvitadoKg],
      ["Água virtual preservada (L)", relatorio.totais.totalAguaVirtualLitro],
      ["Área agrícola poupada (m²)", relatorio.totais.totalAreaAgricolaM2],
      ["Estabelecimentos doadores", relatorio.totais.totalDoadores],
      ["Instituições atendidas", relatorio.totais.totalInstituicoesAtendidas],
    ],
  );

  doc.espaco(14);
  doc.subtitulo("Impacto por Objetivo de Desenvolvimento Sustentável");
  for (const item of relatorio.ods) {
    doc.espaco(6);
    doc.subtitulo(item.titulo);
    doc.paragrafo(item.descricao);
    doc.tabela(
      [
        { rotulo: "Métrica", largura: 320 },
        { rotulo: "Valor", largura: 150, alinhamento: "direita" },
      ],
      item.metricas.map((m) => [m.rotulo, `${m.valor} ${m.unidade}`]),
    );
  }

  if (relatorio.porTipoAlimento.length > 0) {
    doc.espaco(14);
    doc.subtitulo("Por tipo de alimento");
    doc.tabela(
      [
        { rotulo: "Tipo de alimento", largura: 260 },
        { rotulo: "Quantidade (kg)", largura: 120, alinhamento: "direita" },
        { rotulo: "Ocorrências", largura: 100, alinhamento: "direita" },
      ],
      relatorio.porTipoAlimento.map((l) => [
        l.tipoAlimento,
        l.quantidadeKg,
        l.ocorrencias,
      ]),
    );
  }

  if (relatorio.porInstituicao.length > 0) {
    doc.espaco(14);
    doc.subtitulo("Por instituição");
    doc.tabela(
      [
        { rotulo: "Instituição", largura: 220 },
        { rotulo: "Tipo", largura: 130 },
        { rotulo: "Quantidade (kg)", largura: 90, alinhamento: "direita" },
        { rotulo: "Matches", largura: 60, alinhamento: "direita" },
      ],
      relatorio.porInstituicao.map((l) => [
        l.nome,
        l.tipo ?? "",
        l.quantidadeKg,
        l.matches,
      ]),
    );
  }

  if (relatorio.porEstabelecimento.length > 0) {
    doc.espaco(14);
    doc.subtitulo("Por estabelecimento doador");
    doc.tabela(
      [
        { rotulo: "Estabelecimento", largura: 220 },
        { rotulo: "Tipo", largura: 130 },
        { rotulo: "Quantidade (kg)", largura: 90, alinhamento: "direita" },
        { rotulo: "Matches", largura: 60, alinhamento: "direita" },
      ],
      relatorio.porEstabelecimento.map((l) => [
        l.nome,
        l.tipo ?? "",
        l.quantidadeKg,
        l.matches,
      ]),
    );
  }

  return doc.gerar();
}

function formatarPeriodo(periodo: {
  de: string | null;
  ate: string | null;
}): string {
  if (!periodo.de && !periodo.ate) return "Período: todo o histórico";
  const de = periodo.de ? formatarData(periodo.de) : "início";
  const ate = periodo.ate ? formatarData(periodo.ate) : "hoje";
  return `Período: ${de} a ${ate}`;
}

function formatarData(iso: string): string {
  return new Date(iso).toLocaleDateString("pt-BR");
}

function formatarDataHora(iso: string): string {
  return new Date(iso).toLocaleString("pt-BR");
}
