"use client";

import { type ReactNode, useSyncExternalStore } from "react";
import type { Session } from "next-auth";
import { lerSessao, ouvirSessao } from "./sessao-guardada";
import { instalarServidor, entrarNoServidor } from "./servidor";
import { gravarSessao } from "./sessao-guardada";

// Antes de qualquer tela buscar dados.
if (typeof window !== "undefined") instalarServidor();

export function SessionProvider({ children }: { children: ReactNode }) {
  return children;
}

export function useSession(): { data: Session | null; status: "loading" | "authenticated" | "unauthenticated" } {
  const sessao = useSyncExternalStore<Session | null | undefined>(ouvirSessao, lerSessao, () => undefined);
  if (sessao === undefined) return { data: null, status: "loading" };
  return { data: sessao, status: sessao ? "authenticated" : "unauthenticated" };
}

export async function signIn(
  _provedor: string,
  { email, senha }: { email: string; senha: string; redirect?: boolean },
): Promise<{ error?: string; code?: string }> {
  return entrarNoServidor({ email, senha });
}

export async function signOut({ callbackUrl = "/" }: { callbackUrl?: string } = {}): Promise<void> {
  gravarSessao(null);
  // Recarrega por inteiro, como o signOut do NextAuth.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  location.href = `${process.env.NEXT_PUBLIC_DEMO_BASE}${callbackUrl}`;
}
