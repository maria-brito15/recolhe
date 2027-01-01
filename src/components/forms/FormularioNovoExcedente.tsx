"use client";

import { useState, FormEvent } from "react";
import { Aviso } from "@/components/ui/Aviso";
import { Botao } from "@/components/ui/Botao";
import { Entrada } from "@/components/ui/Campo";
import { useCriarExcedente } from "@/lib/hooks/useExcedentes";

/** Data no formato do campo datetime-local, no fuso de quem usa. */
function paraCampo(data: Date): string {
  return new Date(data.getTime() - data.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

export function FormularioNovoExcedente({
  estabelecimentoId,
  inicial,
  aoCriar,
}: {
  estabelecimentoId: string;
  inicial?: { tipoAlimento: string; quantidadeKg: number };
  aoCriar: (convites: number) => void;
}) {
  const { executar, carregando, erro } = useCriarExcedente();
  const [tipoAlimento, setTipoAlimento] = useState(inicial?.tipoAlimento ?? "");
  const [quantidadeKg, setQuantidadeKg] = useState(inicial ? String(inicial.quantidadeKg) : "");
  const [minimo] = useState(() => paraCampo(new Date()));
  const [previstoPara, setPrevistoPara] = useState(() =>
    paraCampo(new Date(Date.now() + 6 * 60 * 60 * 1000)),
  );

  async function aoEnviar(e: FormEvent) {
    e.preventDefault();
    const resultado = await executar("/api/excedentes", {
      estabelecimentoId,
      tipoAlimento,
      quantidadeKg: Number(quantidadeKg),
      previstoPara: new Date(previstoPara).toISOString(),
    });
    if (resultado) aoCriar(resultado.excedente.matches?.length ?? 0);
  }

  return (
    <form onSubmit={aoEnviar} className="flex flex-col gap-5">
      <Entrada
        rotulo="O que sobrou"
        id="tipoAlimento"
        placeholder="verduras, pães, frutas"
        required
        value={tipoAlimento}
        onChange={(e) => setTipoAlimento(e.target.value)}
      />
      <Entrada
        rotulo="Quantos kg"
        id="quantidadeKg"
        type="number"
        inputMode="decimal"
        min={0.1}
        step="any"
        required
        value={quantidadeKg}
        onChange={(e) => setQuantidadeKg(e.target.value)}
      />
      <Entrada
        rotulo="Pode ser retirado até"
        id="previstoPara"
        type="datetime-local"
        min={minimo}
        required
        value={previstoPara}
        onChange={(e) => setPrevistoPara(e.target.value)}
      />
      {erro && <Aviso tom="erro">{erro}</Aviso>}
      <Botao type="submit" tamanho="lg" carregando={carregando}>
        Publicar e convidar
      </Botao>
    </form>
  );
}
