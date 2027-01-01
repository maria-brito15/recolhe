// lib/http/ssrf-guard.ts
//
// Protege contra Server-Side Request Forgery: bloqueia URLs de webhook que
// apontem para endereços de rede interna/privada, para que um admin
// (malicioso ou com credenciais comprometidas) não consiga usar o recurso
// de webhooks para fazer o servidor da aplicação acessar a rede interna da
// infraestrutura — incluindo endpoints de metadados de nuvem, que
// costumam expor credenciais (ex.: 169.254.169.254 na AWS/GCP/Azure).
//
// Resolve o DNS e valida o(s) IP(s) resultante(s), não só a string da URL,
// para não ser contornado por um hostname público que resolve para um IP
// privado (DNS rebinding).

import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

const HOSTS_BLOQUEADOS = new Set(["localhost", "metadata.google.internal"]);

/**
 * Faixas de IP consideradas privadas/internas/reservadas, incluindo o
 * endereço de metadados de nuvem (169.254.169.254 e o bloco link-local
 * inteiro, usado por AWS, GCP e Azure).
 */
function ipV4EhPrivado(ip: string): boolean {
  const partes = ip.split(".").map(Number);
  if (partes.length !== 4 || partes.some((p) => Number.isNaN(p))) return true; // formato inesperado: bloqueia por precaução

  const [a, b] = partes;
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 127) return true; // loopback
  if (a === 0) return true; // "esta rede"
  if (a === 169 && b === 254) return true; // link-local (inclui metadados de nuvem)
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 192 && b === 0 && partes[2] === 0) return true; // IETF protocol assignments
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT 100.64.0.0/10
  if (a >= 224) return true; // multicast + reservado (224.0.0.0+)

  return false;
}

function ipV6EhPrivado(ip: string): boolean {
  const normalizado = ip.toLowerCase();
  if (normalizado === "::1" || normalizado === "::") return true; // loopback e não especificado
  if (normalizado.startsWith("ff")) return true; // multicast ff00::/8
  if (normalizado.startsWith("64:ff9b:")) return true; // NAT64: embute um IPv4 qualquer
  if (normalizado.startsWith("::ffff:")) {
    // IPv4-mapped: reavalia como IPv4
    return ipV4EhPrivado(normalizado.replace("::ffff:", ""));
  }
  if (/^fe[89ab]/.test(normalizado)) return true; // link-local fe80::/10
  if (normalizado.startsWith("fc") || normalizado.startsWith("fd")) return true; // unique local (fc00::/7)
  return false;
}

export class UrlWebhookBloqueadaError extends Error {
  constructor(motivo: string) {
    super(`URL de webhook bloqueada: ${motivo}`);
    this.name = "UrlWebhookBloqueadaError";
  }
}

/**
 * Lança UrlWebhookBloqueadaError se a URL apontar para rede interna.
 * Deve ser chamada tanto ao criar/atualizar um webhook quanto — de novo —
 * imediatamente antes de cada envio, já que o DNS pode mudar entre o
 * cadastro e a entrega (DNS rebinding).
 */
export async function garantirUrlPublica(urlTexto: string): Promise<void> {
  let url: URL;
  try {
    url = new URL(urlTexto);
  } catch {
    throw new UrlWebhookBloqueadaError("URL malformada");
  }

  const host = url.hostname.toLowerCase();

  if (HOSTS_BLOQUEADOS.has(host)) {
    throw new UrlWebhookBloqueadaError(`host "${host}" não é permitido`);
  }

  // Host já é um literal de IP: valida direto, sem DNS.
  if (isIP(host)) {
    const privado = host.includes(":") ? ipV6EhPrivado(host) : ipV4EhPrivado(host);
    if (privado) {
      throw new UrlWebhookBloqueadaError("aponta para um endereço IP privado/reservado");
    }
    return;
  }

  // Host é um nome — resolve e valida TODOS os IPs retornados, já que um
  // hostname pode ter múltiplos registros A/AAAA e basta um interno para
  // representar risco.
  let enderecos: { address: string }[];
  try {
    enderecos = await lookup(host, { all: true, verbatim: true });
  } catch {
    throw new UrlWebhookBloqueadaError("não foi possível resolver o host");
  }

  if (enderecos.length === 0) {
    throw new UrlWebhookBloqueadaError("host não resolveu para nenhum endereço");
  }

  for (const { address } of enderecos) {
    const privado = address.includes(":") ? ipV6EhPrivado(address) : ipV4EhPrivado(address);
    if (privado) {
      throw new UrlWebhookBloqueadaError(
        `o host resolve para um endereço IP privado/reservado (${address})`,
      );
    }
  }
}
