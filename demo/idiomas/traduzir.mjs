// Traduz as telas da demonstração para o inglês durante a montagem. O app continua só em português.
// Lê a árvore do código: troca textos de JSX, textos entre aspas e modelos (`Olá, ${nome}` vira "Olá, {0}").
import { readFileSync, writeFileSync } from "node:fs";
import ts from "typescript";

const ATRIBUTOS_TECNICOS = /^(className|class|href|src|id|name|type|key|d|fill|stroke|viewBox|role|rel|target|method|htmlFor|autoComplete|inputMode|style|sizes|points|transform|variante|tamanho|tom|cor|icone|stroke\w+|data-.*|aria-(labelledby|describedby|controls|live|current|hidden|haspopup))$/;
const limpo = (texto) => texto.replace(/\s+/g, " ").trim();
const pareceTexto = (t) => /\p{L}{2}/u.test(t) && (/[áàâãéêíóôõúçÁÂÃÉÊÍÓÔÕÚÇ]/.test(t) || /^\p{Lu}[\p{Ll}]/u.test(t) || / \p{L}+ /u.test(` ${t} `) && / /.test(t));
const pareceTecnico = (t) =>
  /^(use (client|strict|server)|[\w@./-]*\/[\w@./[\]-]*|https?:.*|[A-Z][A-Z0-9_]+|[a-z0-9]+([-_.:][\w.:-]+)+)$/.test(t) ||
  /(^| )(flex|grid|block|hidden|absolute|relative|fixed|sticky|rounded[\w-]*|border[\w-]*|(sm|md|lg|xl|hover|focus|dark|disabled|focus-visible):\S+|-?[mpwh][xytblr]?-[\w./[\]]+|(text|bg|font|min|max|gap|size|space|items|justify|inset|top|left|leading|tracking|shadow|ring)-\S+)( |$)/.test(t) ||
  /^(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|TRUNCATE|WITH) /.test(t) || /^[\d\s.,%#()-]+$/.test(t) || /^(M|m)[\d.\s-]/.test(t);

/** Chama `achou(no, texto, tipo)` para cada texto que pode aparecer na tela. */
function percorrer(arvore, achou) {
  const visitar = (no) => {
    if (ts.isImportDeclaration(no) || ts.isExportDeclaration(no) || ts.isTypeNode(no) || ts.isInterfaceDeclaration(no) || ts.isTypeAliasDeclaration(no)) return;
    if (ts.isCallExpression(no) && /^(console\.\w+|require|import|logger\.\w+|URLSearchParams)$/.test(no.expression.getText(arvore))) return;
    if (ts.isJsxText(no)) {
      const t = limpo(no.text);
      if (/\p{L}/u.test(t)) achou(no, t, "jsx");
    } else if (ts.isStringLiteral(no) || ts.isNoSubstitutionTemplateLiteral(no)) {
      const pai = no.parent;
      const tecnico =
        (ts.isJsxAttribute(pai) && ATRIBUTOS_TECNICOS.test(pai.name.getText(arvore))) ||
        (ts.isPropertyAssignment(pai) && pai.name === no) || ts.isElementAccessExpression(pai) || ts.isTaggedTemplateExpression(pai) ||
        ts.isCaseClause(pai) || (ts.isBinaryExpression(pai) && /^[!=]==?$/.test(pai.operatorToken.getText(arvore)));
      const t = limpo(no.text);
      if (!tecnico && !pareceTecnico(t) && (pareceTexto(t) || ts.isJsxAttribute(pai))) achou(no, t, "texto");
    } else if (ts.isTemplateExpression(no) && !ts.isTaggedTemplateExpression(no.parent)) {
      const t = [no.head.text, ...no.templateSpans.map((p, i) => `{${i}}${p.literal.text}`)].join("");
      const so = t.replace(/\{\d+\}/g, " ");
      if (/\p{L}{2}/u.test(so) && !pareceTecnico(limpo(so)) && !/^(https?:|\/|\?|#)/.test(t) && !/^[\w./?=&:#{}\-[\]]+$/.test(t)) achou(no, limpo(t), "modelo");
      no.templateSpans.forEach((p) => visitar(p.expression));
      return;
    }
    ts.forEachChild(no, visitar);
  };
  visitar(arvore);
}

const ler = (arquivo) => {
  const codigo = readFileSync(arquivo, "utf8");
  return { codigo, arvore: ts.createSourceFile(arquivo, codigo, ts.ScriptTarget.Latest, true, arquivo.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS) };
};

export function extrair(arquivos) {
  const textos = new Map();
  for (const arquivo of arquivos) {
    const { arvore } = ler(arquivo);
    percorrer(arvore, (_, t) => textos.has(t) || textos.set(t, arquivo));
  }
  return textos;
}

/** Lê "português => inglês" por linha. "=" quer dizer que o texto fica igual. */
export function lerDicionario(arquivo) {
  const pares = readFileSync(arquivo, "utf8")
    .split("\n")
    .filter((linha) => linha.trim() && !linha.startsWith("# "))
    .map((linha) => {
      const [de, para, ...resto] = linha.split(" => ");
      if (!para || resto.length) throw new Error(`[demo] linha inválida no dicionário: ${linha}`);
      const valores = (t) => (t.match(/\{\d+\}/g) ?? []).sort().join();
      if (para !== "=" && valores(de) !== valores(para)) throw new Error(`[demo] valores diferentes na tradução: ${linha}`);
      return [de.trim(), para === "=" ? null : para.trim()];
    });
  return new Map(pares);
}

const comEspacos = (original, traduzido) => /^\s*/.exec(original)[0] + traduzido + (/\S/.test(original) ? /\s*$/.exec(original)[0] : "");

/** Reescreve os arquivos no lugar e falha se algum texto não tiver tradução. */
export function traduzir(arquivos, dicionario, ignorar = []) {
  const faltando = new Set();
  const usados = new Set();

  for (const arquivo of arquivos) {
    const { codigo, arvore } = ler(arquivo);

    const reescrever = (raiz, inicio, fim) => {
      const trocas = [];
      percorrer(arvore, (no, texto, tipo) => {
        if (no.getStart(arvore) < inicio || no.end > fim || no === raiz) return;
        if (trocas.some((t) => no.getStart(arvore) >= t.de && no.end <= t.ate)) return;
        if (!dicionario.has(texto)) {
          if (!ignorar.some((r) => r.test(texto))) faltando.add(`${arquivo}: ${texto}`);
          return;
        }
        usados.add(texto);
        const ingles = dicionario.get(texto);
        if (ingles === null) return;
        if (tipo === "jsx") {
          if (/[{}<>]/.test(ingles)) throw new Error(`[demo] sinal não permitido em texto de tela: ${ingles}`);
          trocas.push({ de: no.pos, ate: no.end, por: comEspacos(no.text, ingles) });
        } else if (tipo === "modelo") {
          const cru = (t) => t.replace(/[\\`]|\$\{/g, "\\$&");
          const valores = no.templateSpans.map((p) => `\${${reescrever(no, p.expression.getStart(arvore), p.expression.end)}}`);
          const inteiro = no.head.text + "x" + no.templateSpans.at(-1).literal.text;
          const novo = ingles.split(/(\{\d+\})/).map((p) => (/^\{\d+\}$/.test(p) ? valores[p.slice(1, -1)] : cru(p))).join("");
          trocas.push({ de: no.getStart(arvore), ate: no.end, por: `\`${comEspacos(inteiro, novo)}\`` });
        } else {
          const final = comEspacos(no.text, ingles);
          const por = ts.isJsxAttribute(no.parent) ? `"${final.replaceAll('"', "&quot;")}"` : JSON.stringify(final);
          trocas.push({ de: no.getStart(arvore), ate: no.end, por });
        }
      });
      let saida = "";
      let onde = inicio;
      for (const { de, ate, por } of trocas.sort((a, b) => a.de - b.de)) {
        saida += codigo.slice(onde, de) + por;
        onde = ate;
      }
      return saida + codigo.slice(onde, fim);
    };

    const novo = reescrever(null, 0, codigo.length);
    if (novo !== codigo) writeFileSync(arquivo, novo);
  }
  if (faltando.size) throw new Error(`[demo] textos sem tradução (demo/idiomas/en.txt):\n${[...faltando].join("\n")}`);
  const sobras = [...dicionario.keys()].filter((t) => !usados.has(t));
  if (sobras.length) console.warn(`[demo] traduções sem uso:\n${sobras.join("\n")}`);
}
