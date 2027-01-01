import type { Metadata } from "next";
import { FormularioLogin } from "@/components/forms/FormularioLogin";
import { destinoInterno } from "@/lib/destino";

export const metadata: Metadata = { title: "Entrar" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string | string[] }>;
}) {
  return <FormularioLogin destino={destinoInterno((await searchParams).callbackUrl)} />;
}
