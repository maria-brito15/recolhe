"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { FormularioRegistro } from "@/components/forms/FormularioRegistro";

function Formulario() {
  const perfil = useSearchParams().get("perfil");
  return <FormularioRegistro key={perfil} perfilInicial={perfil === "instituicao" ? "INSTITUICAO" : "ESTABELECIMENTO"} />;
}

export default function RegistroPage() {
  return (
    <Suspense>
      <Formulario />
    </Suspense>
  );
}
