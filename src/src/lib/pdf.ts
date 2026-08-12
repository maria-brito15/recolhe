// lib/pdf.ts

interface ColunaTabela {
  rotulo: string;
  largura: number;
  alinhamento?: "esquerda" | "direita";
}

type BlocoPdf =
  | { tipo: "titulo"; texto: string }
  | { tipo: "subtitulo"; texto: string }
  | { tipo: "paragrafo"; texto: string }
  | { tipo: "espaco"; altura: number }
  | { tipo: "linhaDivisoria" }
  | { tipo: "tabela"; colunas: ColunaTabela[]; linhas: (string | number)[][] };

interface ComandoTexto {
  texto: string;
  x: number;
  y: number;
  tamanho: number;
  negrito: boolean;
}

interface ComandoLinha {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

interface PaginaPdf {
  textos: ComandoTexto[];
  linhas: ComandoLinha[];
}

const PAGINA_LARGURA = 595.28; 
const PAGINA_ALTURA = 841.89;
const MARGEM = 48;
const MARGEM_INFERIOR = 56;
const LARGURA_UTIL = PAGINA_LARGURA - MARGEM * 2;

const TAMANHO_TITULO = 18;
const TAMANHO_SUBTITULO = 12.5;
const TAMANHO_PARAGRAFO = 10;
const TAMANHO_TABELA_CABECALHO = 9;
const TAMANHO_TABELA_CELULA = 9;

function larguraAproximada(
  texto: string,
  tamanho: number,
  negrito: boolean,
): number {
  const fator = negrito ? 0.56 : 0.5;
  return texto.length * tamanho * fator;
}

function quebrarEmLinhas(
  texto: string,
  tamanho: number,
  larguraMax: number,
): string[] {
  const palavras = texto.split(/\s+/).filter(Boolean);
  if (palavras.length === 0) return [""];

  const linhas: string[] = [];
  let atual = "";
  for (const palavra of palavras) {
    const tentativa = atual ? `${atual} ${palavra}` : palavra;
    if (atual && larguraAproximada(tentativa, tamanho, false) > larguraMax) {
      linhas.push(atual);
      atual = palavra;
    } else {
      atual = tentativa;
    }
  }
  if (atual) linhas.push(atual);
  return linhas;
}

const SUBSTITUICOES_TIPOGRAFICAS: [RegExp, string][] = [
  [/[\u2013\u2014]/g, "-"], // en dash, em dash
  [/[\u2018\u2019]/g, "'"], // aspas simples curvas
  [/[\u201c\u201d]/g, '"'], // aspas duplas curvas
  [/\u2026/g, "..."], // reticências
  [/\u00a0/g, " "], // espaço não separável
];

function normalizarTipografia(texto: string): string {
  return SUBSTITUICOES_TIPOGRAFICAS.reduce(
    (acc, [regex, subst]) => acc.replace(regex, subst),
    texto,
  );
}

function escaparPdf(texto: string): string {
  const normalizado = normalizarTipografia(texto);
  return normalizado
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function paraBytesLatin1(texto: string): Buffer {
  const bytes = Buffer.alloc(texto.length);
  for (let i = 0; i < texto.length; i++) {
    const codigo = texto.charCodeAt(i);
    bytes[i] = codigo <= 0xff ? codigo : 0x3f;
  }
  return bytes;
}

export class DocumentoPdf {
  private blocos: BlocoPdf[] = [];

  titulo(texto: string): this {
    this.blocos.push({ tipo: "titulo", texto });
    return this;
  }

  subtitulo(texto: string): this {
    this.blocos.push({ tipo: "subtitulo", texto });
    return this;
  }

  paragrafo(texto: string): this {
    this.blocos.push({ tipo: "paragrafo", texto });
    return this;
  }

  espaco(altura = 10): this {
    this.blocos.push({ tipo: "espaco", altura });
    return this;
  }

  linhaDivisoria(): this {
    this.blocos.push({ tipo: "linhaDivisoria" });
    return this;
  }

  tabela(colunas: ColunaTabela[], linhas: (string | number)[][]): this {
    this.blocos.push({ tipo: "tabela", colunas, linhas });
    return this;
  }

  private layout(): PaginaPdf[] {
    const paginas: PaginaPdf[] = [];
    let pagina: PaginaPdf = { textos: [], linhas: [] };
    let y = PAGINA_ALTURA - MARGEM;

    const iniciarNovaPagina = () => {
      paginas.push(pagina);
      pagina = { textos: [], linhas: [] };
      y = PAGINA_ALTURA - MARGEM;
    };

    const garantirEspaco = (alturaNecessaria: number) => {
      if (y - alturaNecessaria < MARGEM_INFERIOR) {
        iniciarNovaPagina();
      }
    };

    const escreverLinha = (
      texto: string,
      tamanho: number,
      negrito: boolean,
      x = MARGEM,
    ) => {
      pagina.textos.push({ texto, x, y, tamanho, negrito });
      y -= tamanho * 1.35;
    };

    const layoutTabela = (bloco: Extract<BlocoPdf, { tipo: "tabela" }>) => {
      const alturaLinha = TAMANHO_TABELA_CELULA * 1.7;
      const larguraTotal = bloco.colunas.reduce(
        (soma, c) => soma + c.largura,
        0,
      );

      const desenharCabecalho = () => {
        garantirEspaco(alturaLinha * 2);
        let x = MARGEM;
        for (const coluna of bloco.colunas) {
          pagina.textos.push({
            texto: coluna.rotulo,
            x,
            y,
            tamanho: TAMANHO_TABELA_CABECALHO,
            negrito: true,
          });
          x += coluna.largura;
        }
        y -= alturaLinha * 0.75;
        pagina.linhas.push({
          x1: MARGEM,
          y1: y,
          x2: MARGEM + larguraTotal,
          y2: y,
        });
        y -= alturaLinha * 0.55;
      };

      desenharCabecalho();

      for (const linha of bloco.linhas) {
        const precisaNovaPagina = y - alturaLinha < MARGEM_INFERIOR;
        if (precisaNovaPagina) {
          iniciarNovaPagina();
          desenharCabecalho();
        }

        let x = MARGEM;
        bloco.colunas.forEach((coluna, indice) => {
          const valorBruto = linha[indice];
          const texto =
            valorBruto === undefined || valorBruto === null
              ? ""
              : String(valorBruto);
          const alinhamento = coluna.alinhamento ?? "esquerda";
          const posicaoX =
            alinhamento === "direita"
              ? x +
                coluna.largura -
                larguraAproximada(texto, TAMANHO_TABELA_CELULA, false) -
                4
              : x;
          pagina.textos.push({
            texto,
            x: posicaoX,
            y,
            tamanho: TAMANHO_TABELA_CELULA,
            negrito: false,
          });
          x += coluna.largura;
        });
        y -= alturaLinha;
      }

      y -= 6;
    };

    for (const bloco of this.blocos) {
      if (bloco.tipo === "titulo") {
        garantirEspaco(TAMANHO_TITULO * 1.6);
        escreverLinha(bloco.texto, TAMANHO_TITULO, true);
        y -= 4;
      } else if (bloco.tipo === "subtitulo") {
        garantirEspaco(TAMANHO_SUBTITULO * 1.6);
        escreverLinha(bloco.texto, TAMANHO_SUBTITULO, true);
      } else if (bloco.tipo === "paragrafo") {
        for (const linha of quebrarEmLinhas(
          bloco.texto,
          TAMANHO_PARAGRAFO,
          LARGURA_UTIL,
        )) {
          garantirEspaco(TAMANHO_PARAGRAFO * 1.5);
          escreverLinha(linha, TAMANHO_PARAGRAFO, false);
        }
      } else if (bloco.tipo === "espaco") {
        garantirEspaco(bloco.altura);
        y -= bloco.altura;
      } else if (bloco.tipo === "linhaDivisoria") {
        garantirEspaco(10);
        pagina.linhas.push({
          x1: MARGEM,
          y1: y,
          x2: PAGINA_LARGURA - MARGEM,
          y2: y,
        });
        y -= 10;
      } else if (bloco.tipo === "tabela") {
        layoutTabela(bloco);
      }
    }

    paginas.push(pagina);
    return paginas;
  }

  gerar(): Buffer {
    const paginas = this.layout();

    const offsets: number[] = [];
    let posicao = 0;
    const partes: Buffer[] = [];

    const cabecalho = Buffer.from("%PDF-1.4\n%\xe2\xe3\xcf\xd3\n", "binary");
    partes.push(cabecalho);
    posicao += cabecalho.length;

    const registrarObjeto = (numero: number, conteudo: Buffer) => {
      offsets[numero] = posicao;
      partes.push(conteudo);
      posicao += conteudo.length;
    };

    const numFontRegular = 1;
    const numFontBold = 2;
    const numPagesRoot = 3;
    const numCatalog = 4;
    const primeiraPagina = 5;

    const totalPaginas = paginas.length;
    const numeroObjPagina = (i: number) => primeiraPagina + i * 2;
    const numeroObjConteudo = (i: number) => primeiraPagina + i * 2 + 1;

    registrarObjeto(
      numFontRegular,
      Buffer.from(
        `${numFontRegular} 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n`,
        "binary",
      ),
    );
    registrarObjeto(
      numFontBold,
      Buffer.from(
        `${numFontBold} 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n`,
        "binary",
      ),
    );

    const idsPaginas = paginas.map((_, i) => numeroObjPagina(i));
    registrarObjeto(
      numPagesRoot,
      Buffer.from(
        `${numPagesRoot} 0 obj\n<< /Type /Pages /Kids [${idsPaginas.map((id) => `${id} 0 R`).join(" ")}] /Count ${totalPaginas} >>\nendobj\n`,
        "binary",
      ),
    );

    registrarObjeto(
      numCatalog,
      Buffer.from(
        `${numCatalog} 0 obj\n<< /Type /Catalog /Pages ${numPagesRoot} 0 R >>\nendobj\n`,
        "binary",
      ),
    );

    paginas.forEach((pagina, indice) => {
      const numPagina = numeroObjPagina(indice);
      const numConteudo = numeroObjConteudo(indice);

      const comandos: Buffer[] = [];
      comandos.push(Buffer.from("q\n1 0 0 1 0 0 cm\n", "binary"));

      for (const linha of pagina.linhas) {
        comandos.push(
          Buffer.from(
            `0.6 w\n${linha.x1.toFixed(2)} ${linha.y1.toFixed(2)} m ${linha.x2.toFixed(2)} ${linha.y2.toFixed(2)} l S\n`,
            "binary",
          ),
        );
      }

      for (const texto of pagina.textos) {
        const fonte = texto.negrito ? "/F2" : "/F1";
        const textoBytes = paraBytesLatin1(escaparPdf(texto.texto));
        const abre = Buffer.from(
          `BT\n${fonte} ${texto.tamanho.toFixed(2)} Tf\n${texto.x.toFixed(2)} ${texto.y.toFixed(2)} Td\n(`,
          "binary",
        );
        const fecha = Buffer.from(") Tj\nET\n", "binary");
        comandos.push(Buffer.concat([abre, textoBytes, fecha]));
      }

      comandos.push(Buffer.from("Q\n", "binary"));
      const stream = Buffer.concat(comandos);

      const conteudoObj = Buffer.concat([
        Buffer.from(
          `${numConteudo} 0 obj\n<< /Length ${stream.length} >>\nstream\n`,
          "binary",
        ),
        stream,
        Buffer.from("\nendstream\nendobj\n", "binary"),
      ]);

      const paginaObj = Buffer.from(
        `${numPagina} 0 obj\n<< /Type /Page /Parent ${numPagesRoot} 0 R /MediaBox [0 0 ${PAGINA_LARGURA} ${PAGINA_ALTURA}] ` +
          `/Resources << /Font << /F1 ${numFontRegular} 0 R /F2 ${numFontBold} 0 R >> >> /Contents ${numConteudo} 0 R >>\nendobj\n`,
        "binary",
      );

      registrarObjeto(numPagina, paginaObj);
      registrarObjeto(numConteudo, conteudoObj);
    });

    const totalObjetos = offsets.length;
    const inicioXref = posicao;

    let xref = `xref\n0 ${totalObjetos}\n0000000000 65535 f \n`;
    for (let i = 1; i < totalObjetos; i++) {
      const offset = offsets[i] ?? 0;
      xref += `${String(offset).padStart(10, "0")} 00000 n \n`;
    }
    const xrefBuffer = Buffer.from(xref, "binary");
    partes.push(xrefBuffer);
    posicao += xrefBuffer.length;

    const trailer = Buffer.from(
      `trailer\n<< /Size ${totalObjetos} /Root ${numCatalog} 0 R >>\nstartxref\n${inicioXref}\n%%EOF\n`,
      "binary",
    );
    partes.push(trailer);

    return Buffer.concat(partes);
  }
}

export function gerarPdfSimples(titulo: string, paragrafos: string[]): Buffer {
  const doc = new DocumentoPdf();
  doc.titulo(titulo);
  doc.espaco(6);
  for (const paragrafo of paragrafos) doc.paragrafo(paragrafo);
  return doc.gerar();
}
