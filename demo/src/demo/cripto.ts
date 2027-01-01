import { hmac } from "@noble/hashes/hmac.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, utf8ToBytes } from "@noble/hashes/utils.js";

/** O que o app usa de node:crypto. */
export function createHash(_algoritmo: "sha256") {
  return { update: (texto: string) => ({ digest: (_f: "hex") => bytesToHex(sha256(utf8ToBytes(texto))) }) };
}

export function createHmac(_algoritmo: "sha256", segredo: string) {
  return {
    update: (texto: string) => ({
      digest: (_f: "hex") => bytesToHex(hmac(sha256, utf8ToBytes(segredo), utf8ToBytes(texto))),
    }),
  };
}

export function randomBytes(tamanho: number) {
  const bytes = crypto.getRandomValues(new Uint8Array(tamanho));
  return { toString: (_f: "hex") => bytesToHex(bytes) };
}

export function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  let diferenca = a.length ^ b.length;
  for (let i = 0; i < a.length; i++) diferenca |= a[i] ^ b[i];
  return diferenca === 0;
}
