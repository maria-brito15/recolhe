/** O navegador não resolve DNS: qualquer domínio vale como público, e nada sai daqui de verdade. */
export async function lookup(_host: string, _opcoes?: unknown) {
  return [{ address: "203.0.113.10", family: 4 }];
}

export function isIP(texto: string): 0 | 4 | 6 {
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(texto)) return 4;
  return texto.includes(":") ? 6 : 0;
}

export async function entregaSimulada(_url: string | URL, _init?: RequestInit): Promise<Response> {
  return new Response("Entrega simulada: a demonstração não envia dados para fora do navegador.");
}
