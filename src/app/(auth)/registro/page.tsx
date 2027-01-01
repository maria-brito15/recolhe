import type { Metadata } from "next";
import { FormularioRegistro } from "@/components/forms/FormularioRegistro";

export const metadata: Metadata = { title: "Criar conta" };

export default async function RegistroPage({
  searchParams,
}: {
  searchParams: Promise<{ perfil?: string | string[] }>;
}) {
  const { perfil } = await searchParams;
  return (
    <FormularioRegistro perfilInicial={perfil === "instituicao" ? "INSTITUICAO" : "ESTABELECIMENTO"} />
  );
}
