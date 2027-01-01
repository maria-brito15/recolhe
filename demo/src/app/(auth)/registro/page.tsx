"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Aviso } from "@/components/ui/Aviso";
import { FormularioRegistro } from "@/components/forms/FormularioRegistro";

function Formulario() {
  const perfil = useSearchParams().get("perfil");
  return <FormularioRegistro key={perfil} perfilInicial={perfil === "instituicao" ? "INSTITUICAO" : "ESTABELECIMENTO"} />;
}

export default function RegistroPage() {
  return (
    <>
      <div className="mb-6">
        <Aviso tom="info">
          Esta é uma demonstração. Invente os dados e a senha: a conta fica só neste navegador.
        </Aviso>
      </div>
      <Suspense>
        <Formulario />
      </Suspense>
    </>
  );
}
