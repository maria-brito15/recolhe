"use client";

import { useState, FormEvent } from "react";
import { Entrada } from "@/components/ui/Campo";
import { Botao } from "@/components/ui/Botao";
import { useCriarExcedente } from "@/lib/hooks/useExcedentes";

export function FormularioNovoExcedente({
  estabelecimentoId,
  aoCriar,
  aoCancelar,
}: {
  estabelecimentoId: string;
  aoCriar: () => void;
  aoCancelar: () => void;
}) {
  const { executar, carregando, erro } = useCriarExcedente();
  const [tipoAlimento, setTipoAlimento] = useState("");
  const [quantidadeKg, setQuantidadeKg] = useState("");
  const [previstoPara, setPrevistoPara] = useState("");

  async function aoEnviar(e: FormEvent) {
    e.preventDefault();
    const resultado = await executar("/api/excedentes", {
      estabelecimentoId,
      tipoAlimento,
      quantidadeKg: Number(quantidadeKg),
      previstoPara: new Date(previstoPara).toISOString(),
    });
    if (resultado) {
      setTipoAlimento("");
      setQuantidadeKg("");
      setPrevistoPara("");
      aoCriar();
    }
  }

  return (
    <form onSubmit={aoEnviar} className="flex flex-col gap-4">
      <Entrada
        rotulo="Tipo de alimento"
        id="tipoAlimento"
        placeholder="ex.: verduras, pães, frutas"
        required
        value={tipoAlimento}
        onChange={(e) => setTipoAlimento(e.target.value)}
      />
      <div className="grid grid-cols-2 gap-3">
        <Entrada
          rotulo="Quantidade (kg)"
          id="quantidadeKg"
          type="number"
          min={0.1}
          step="0.1"
          required
          value={quantidadeKg}
          onChange={(e) => setQuantidadeKg(e.target.value)}
        />
        <Entrada
          rotulo="Disponível até"
          id="previstoPara"
          type="datetime-local"
          required
          value={previstoPara}
          onChange={(e) => setPrevistoPara(e.target.value)}
        />
      </div>

      {erro && (
        <p className="text-sm text-vermelho bg-vermelho/10 border border-vermelho/30 rounded-lg px-3 py-2">
          {erro}
        </p>
      )}

      <div className="flex gap-3 mt-1">
        <Botao type="submit" carregando={carregando}>
          Publicar excedente
        </Botao>
        <Botao type="button" variante="fantasma" onClick={aoCancelar}>
          Cancelar
        </Botao>
      </div>
    </form>
  );
}
