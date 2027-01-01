// lib/rotulos.ts

export const ROTULO_TIPO_ESTABELECIMENTO: Record<string, string> = {
  FEIRA: "Feira",
  MERCADO: "Mercado",
  PRODUTOR: "Produtor",
};

export const ROTULO_TIPO_INSTITUICAO: Record<string, string> = {
  ONG: "ONG",
  BANCO_DE_ALIMENTOS: "Banco de alimentos",
  COZINHA_SOLIDARIA: "Cozinha solidária",
};

export const opcoesDe = (rotulos: Record<string, string>) =>
  Object.entries(rotulos).map(([valor, texto]) => ({ valor, texto }));

export function formatarKg(kg: number): string {
  return `${kg.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} kg`;
}

/** "hoje, 18:30", "amanhã, 09:00" ou "12 de mar., 09:00". */
export function formatarPrazo(data: Date | string, agora = new Date()): string {
  const alvo = new Date(data);
  const hora = alvo.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  const inicioDoDia = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const dias = Math.round((inicioDoDia(alvo) - inicioDoDia(agora)) / 86_400_000);

  if (dias === 0) return `hoje, ${hora}`;
  if (dias === 1) return `amanhã, ${hora}`;
  return `${alvo.toLocaleDateString("pt-BR", { day: "numeric", month: "short" })}, ${hora}`;
}
