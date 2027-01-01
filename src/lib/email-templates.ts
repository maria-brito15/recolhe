// lib/email-templates.ts
//
// Um template (assunto + html + texto) por evento de negócio.
// Mantém lib/email.ts livre de qualquer conhecimento sobre "o que" está
// sendo comunicado: só sabe "enviar".

const APP_URL = process.env.NEXTAUTH_URL || "http://localhost:3000";

export interface DadosTemplateMatch {
  destinatarioNome: string;
  tipoAlimento: string;
  quantidadeKg: number;
  estabelecimentoNome: string;
  matchId: string;
  prazoHoras?: number;
}

export interface TemplateEmail {
  assunto: string;
  html: string;
  texto: string;
}

/** Nome e alimento são digitados por usuários: sem escapar, virariam HTML no e-mail de outra pessoa. */
function escapar(texto: string): string {
  return texto.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );
}

function montar(
  dados: DadosTemplateMatch,
  { assunto, paragrafos, botao }: { assunto: string; paragrafos: string[]; botao: string },
): TemplateEmail {
  const link = `${APP_URL}/matches/${encodeURIComponent(dados.matchId)}`;
  const lote = `${dados.tipoAlimento}, ${dados.quantidadeKg.toLocaleString("pt-BR")} kg`;

  const html = `
    <div style="max-width:520px;margin:0 auto;font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#1d1512;">
      <p style="background:#d22b14;color:#ffffff;font-weight:bold;font-size:20px;padding:16px 24px;margin:0;">ReColhe</p>
      <div style="padding:24px;">
        <p style="margin-top:0;">Olá, ${escapar(dados.destinatarioNome)}.</p>
        <div style="background:#ffcf33;padding:16px 20px;margin:0 0 20px;">
          <strong style="font-size:20px;">${escapar(lote)}</strong><br />
          ${escapar(dados.estabelecimentoNome)}
        </div>
        ${paragrafos.map((p) => `<p>${escapar(p)}</p>`).join("\n        ")}
        <p><a href="${link}" style="display:inline-block;padding:14px 24px;background:#1d1512;color:#ffffff;text-decoration:none;border-radius:999px;font-weight:bold;">${botao}</a></p>
        <p style="color:#5f5550;font-size:14px;">Aviso automático do ReColhe. Para escolher o que recebe, abra ${APP_URL}/preferencias</p>
      </div>
    </div>`;

  const texto = [
    `Olá, ${dados.destinatarioNome}.`,
    `${lote}\n${dados.estabelecimentoNome}`,
    ...paragrafos,
    `${botao}: ${link}`,
    `Aviso automático do ReColhe. Preferências: ${APP_URL}/preferencias`,
  ].join("\n\n");

  return { assunto, html, texto };
}

export function templateMatchPendente(dados: DadosTemplateMatch): TemplateEmail {
  return montar(dados, {
    assunto: `Alimento para buscar perto de você: ${dados.tipoAlimento}`,
    paragrafos: [
      `Você tem ${dados.prazoHoras ?? 2} horas para responder. Depois disso, o convite passa para a próxima instituição.`,
      "O primeiro a confirmar fica com a retirada.",
    ],
    botao: "Responder ao convite",
  });
}

/** Vai para quem doou. */
export function templateMatchConfirmado(dados: DadosTemplateMatch): TemplateEmail {
  return montar(dados, {
    assunto: `Retirada confirmada: ${dados.tipoAlimento}`,
    paragrafos: ["Uma instituição confirmou que vai buscar. Deixe o alimento separado."],
    botao: "Ver quem vem buscar",
  });
}

export function templateMatchConcluido(dados: DadosTemplateMatch): TemplateEmail {
  return montar(dados, {
    assunto: `Coleta concluída: ${dados.tipoAlimento}`,
    paragrafos: ["A coleta foi registrada e já conta no seu relatório de impacto."],
    botao: "Ver a doação",
  });
}

export function templateMatchCancelado(dados: DadosTemplateMatch): TemplateEmail {
  return montar(dados, {
    assunto: `Coleta cancelada: ${dados.tipoAlimento}`,
    paragrafos: ["Esta coleta foi cancelada. Não é preciso ir buscar."],
    botao: "Ver detalhes",
  });
}

export function templateMatchExpirado(dados: DadosTemplateMatch): TemplateEmail {
  return montar(dados, {
    assunto: `Convite vencido: ${dados.tipoAlimento}`,
    paragrafos: ["O prazo para responder terminou e o convite não vale mais."],
    botao: "Ver detalhes",
  });
}
