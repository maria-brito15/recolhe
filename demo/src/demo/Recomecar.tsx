"use client";

import { useState } from "react";
import { Botao } from "@/components/ui/Botao";
import { gravarSessao } from "./sessao-guardada";

export function Recomecar() {
  const [apagando, setApagando] = useState(false);

  async function recomecar() {
    setApagando(true);
    // Qualquer chamada à API garante que o banco esteja aberto.
    await fetch("/api/metrics");
    const { apagarBanco } = await import("./banco");
    await apagarBanco();
    gravarSessao(null);
    location.reload();
  }

  return (
    <Botao variante="secundario" carregando={apagando} onClick={recomecar}>
      Recomeçar com os dados de exemplo
    </Botao>
  );
}
