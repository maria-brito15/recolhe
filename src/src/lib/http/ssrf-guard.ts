// lib/http/ssrf-guard.ts

import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

const HOSTS_BLOQUEADOS = new Set(["localhost", "metadata.google.internal"]);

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
  if (normalizado === "::1") return true; // loopback
  if (normalizado.startsWith("::ffff:")) {
    // IPv4-mapped: reavalia como IPv4
    return ipV4EhPrivado(normalizado.replace("::ffff:", ""));
  }
  if (normalizado.startsWith("fe80:")) return true; // link-local
  if (normalizado.startsWith("fc") || normalizado.startsWith("fd")) return true; // unique local (fc00::/7)
  return false;
}

export class UrlWebhookBloqueadaError extends Error {
  constructor(motivo: string) {
    super(`URL de webhook bloqueada: ${motivo}`);
    this.name = "UrlWebhookBloqueadaError";
  }
}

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

  if (isIP(host)) {
    const privado = host.includes(":") ? ipV6EhPrivado(host) : ipV4EhPrivado(host);
    if (privado) {
      throw new UrlWebhookBloqueadaError("aponta para um endereço IP privado/reservado");
    }
    return;
  }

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
