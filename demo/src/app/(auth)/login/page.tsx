"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { FormularioLogin } from "@/components/forms/FormularioLogin";
import { Contas } from "@/demo/Contas";
import { destinoInterno } from "@/lib/destino";

function Formulario() {
  return <FormularioLogin destino={destinoInterno(useSearchParams().get("callbackUrl") ?? undefined)} />;
}

export default function LoginPage() {
  return (
    <>
      <Suspense>
        <Formulario />
      </Suspense>
      <section className="mt-10" aria-labelledby="titulo-contas">
        <h2 id="titulo-contas" className="mb-3 font-display text-2xl font-bold">
          Ou use uma conta de teste
        </h2>
        <Contas />
      </section>
    </>
  );
}
