// lib/email-templates.ts
//
// Um template (assunto + html + texto) por evento de negócio.
// Mantém lib/email.ts livre de qualquer conhecimento sobre "o que" está
// sendo comunicado — só sabe "enviar".
const APP_URL = process.env.NEXTAUTH_URL || "http://localhost:3000";
const RODAPE_HTML = `<p style="color:#6b7280;font-size:0.9em;">Este é um aviso automático do ReColhe. Não responda a este e-mail.</p>`;
const RODAPE_TEXTO = `\n---\nReColhe - Conectando alimentos a quem precisa`;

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

export function templateMatchPendente(
  dados: DadosTemplateMatch,
): TemplateEmail {
  const link = `${APP_URL}/matches/${dados.matchId}`;
  const assunto = `🍎 Novo excedente disponível para coleta: ${dados.tipoAlimento}`;

  const html = `
    <h1>Olá, ${dados.destinatarioNome}!</h1>
    <p>Um novo excedente de <strong>${dados.tipoAlimento}</strong> está disponível para coleta.</p>
    <ul>
      <li><strong>Quantidade:</strong> ${dados.quantidadeKg} kg</li>
      <li><strong>Estabelecimento:</strong> ${dados.estabelecimentoNome}</li>
      <li><strong>Prazo para confirmação:</strong> ${dados.prazoHoras ?? 2} horas</li>
    </ul>
    <p>
      <a href="${link}" style="display:inline-block;padding:10px 20px;background:#16a34a;color:#fff;text-decoration:none;border-radius:6px;">
        Confirmar coleta agora
      </a>
    </p>
    <p>Se o link não funcionar, acesse: ${link}</p>
    ${RODAPE_HTML}
  `;

  const texto = `
Olá, ${dados.destinatarioNome}!

Um novo excedente de ${dados.tipoAlimento} está disponível para coleta.
Quantidade: ${dados.quantidadeKg} kg
Estabelecimento: ${dados.estabelecimentoNome}
Prazo para confirmação: ${dados.prazoHoras ?? 2} horas

Confirme a coleta em: ${link}
${RODAPE_TEXTO}
  `;

  return { assunto, html, texto };
}

export function templateMatchConfirmado(
  dados: DadosTemplateMatch,
): TemplateEmail {
  const assunto = `✅ Coleta confirmada: ${dados.tipoAlimento}`;

  const html = `
    <h1>Olá, ${dados.destinatarioNome}!</h1>
    <p>A coleta de <strong>${dados.tipoAlimento}</strong> (${dados.quantidadeKg} kg) em <strong>${dados.estabelecimentoNome}</strong> foi confirmada.</p>
    <p>Combine os detalhes finais diretamente com o estabelecimento.</p>
    ${RODAPE_HTML}
  `;

  const texto = `
Olá, ${dados.destinatarioNome}!

A coleta de ${dados.tipoAlimento} (${dados.quantidadeKg} kg) em ${dados.estabelecimentoNome} foi confirmada.
Combine os detalhes finais diretamente com o estabelecimento.
${RODAPE_TEXTO}
  `;

  return { assunto, html, texto };
}

export function templateMatchConcluido(
  dados: DadosTemplateMatch,
): TemplateEmail {
  const assunto = `🎉 Coleta concluída: ${dados.tipoAlimento}`;

  const html = `
    <h1>Olá, ${dados.destinatarioNome}!</h1>
    <p>A coleta de <strong>${dados.tipoAlimento}</strong> (${dados.quantidadeKg} kg) em <strong>${dados.estabelecimentoNome}</strong> foi concluída com sucesso. Obrigado por fazer parte dessa rede!</p>
    ${RODAPE_HTML}
  `;

  const texto = `
Olá, ${dados.destinatarioNome}!

A coleta de ${dados.tipoAlimento} (${dados.quantidadeKg} kg) em ${dados.estabelecimentoNome} foi concluída com sucesso. Obrigado por fazer parte dessa rede!
${RODAPE_TEXTO}
  `;

  return { assunto, html, texto };
}

export function templateMatchCancelado(
  dados: DadosTemplateMatch,
): TemplateEmail {
  const assunto = `❌ Coleta cancelada: ${dados.tipoAlimento}`;

  const html = `
    <h1>Olá, ${dados.destinatarioNome}!</h1>
    <p>A coleta de <strong>${dados.tipoAlimento}</strong> (${dados.quantidadeKg} kg) em <strong>${dados.estabelecimentoNome}</strong> foi cancelada.</p>
    <p>Fique de olho: novos excedentes compatíveis aparecem regularmente.</p>
    ${RODAPE_HTML}
  `;

  const texto = `
Olá, ${dados.destinatarioNome}!

A coleta de ${dados.tipoAlimento} (${dados.quantidadeKg} kg) em ${dados.estabelecimentoNome} foi cancelada.
Fique de olho: novos excedentes compatíveis aparecem regularmente.
${RODAPE_TEXTO}
  `;

  return { assunto, html, texto };
}

export function templateMatchExpirado(
  dados: DadosTemplateMatch,
): TemplateEmail {
  const assunto = `⏰ Prazo expirado: ${dados.tipoAlimento}`;

  const html = `
    <h1>Olá, ${dados.destinatarioNome}!</h1>
    <p>O prazo para confirmar a coleta de <strong>${dados.tipoAlimento}</strong> (${dados.quantidadeKg} kg) em <strong>${dados.estabelecimentoNome}</strong> expirou, e o excedente foi repassado para a próxima instituição da fila.</p>
    <p>Para não perder o prazo da próxima vez, confirme assim que receber o aviso.</p>
    ${RODAPE_HTML}
  `;

  const texto = `
Olá, ${dados.destinatarioNome}!

O prazo para confirmar a coleta de ${dados.tipoAlimento} (${dados.quantidadeKg} kg) em ${dados.estabelecimentoNome} expirou, e o excedente foi repassado para a próxima instituição da fila.
Para não perder o prazo da próxima vez, confirme assim que receber o aviso.
${RODAPE_TEXTO}
  `;

  return { assunto, html, texto };
}
