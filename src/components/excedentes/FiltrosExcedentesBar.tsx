"use client";

import { useEffect, useState } from "react";
import { Entrada, Selecao } from "@/components/ui/Campo";
import { opcoesDe, ROTULO_TIPO_ESTABELECIMENTO } from "@/lib/rotulos";
import type { FiltrosExcedentes } from "@/types/api";

const OPCOES_STATUS = [
  { valor: "DISPONIVEL", texto: "Disponíveis" },
  { valor: "RESERVADO", texto: "Reservados" },
  { valor: "COLETADO", texto: "Coletados" },
  { valor: "EXPIRADO", texto: "Expirados" },
  { valor: "", texto: "Todas" },
];

const OPCOES_ORDEM = [
  { valor: "previstoPara:asc", texto: "Prazo mais curto" },
  { valor: "criadoEm:desc", texto: "Mais recentes" },
  { valor: "quantidadeKg:desc", texto: "Maior quantidade" },
];

export function FiltrosExcedentesBar({
  filtros,
  podeOrdenarPorDistancia,
  aoMudar,
}: {
  filtros: FiltrosExcedentes;
  podeOrdenarPorDistancia: boolean;
  aoMudar: (mudanca: Partial<FiltrosExcedentes>) => void;
}) {
  const [busca, setBusca] = useState(filtros.busca ?? "");

  // Espera a pessoa parar de digitar: uma consulta por palavra, não por letra.
  useEffect(() => {
    const nova = busca.trim() || undefined;
    if (nova === filtros.busca) return;
    const espera = setTimeout(() => aoMudar({ busca: nova }), 350);
    return () => clearTimeout(espera);
  }, [busca, filtros.busca, aoMudar]);

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-[2fr_1fr_1fr_1fr]">
      <div className="col-span-2 lg:col-span-1">
        <Entrada
          rotulo="Alimento"
          id="busca"
          type="search"
          placeholder="banana, pão, verduras"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
      </div>
      <Selecao
        rotulo="Situação"
        id="status"
        opcoes={OPCOES_STATUS}
        value={filtros.status ?? ""}
        onChange={(e) => aoMudar({ status: (e.target.value || undefined) as FiltrosExcedentes["status"] })}
      />
      <Selecao
        rotulo="Quem doa"
        id="tipoEstabelecimento"
        opcoes={[{ valor: "", texto: "Todos" }, ...opcoesDe(ROTULO_TIPO_ESTABELECIMENTO)]}
        value={filtros.tipoEstabelecimento ?? ""}
        onChange={(e) =>
          aoMudar({
            tipoEstabelecimento: (e.target.value || undefined) as FiltrosExcedentes["tipoEstabelecimento"],
          })
        }
      />
      <div className="col-span-2 lg:col-span-1">
        <Selecao
          rotulo="Ordem"
          id="ordenarPor"
          opcoes={
            podeOrdenarPorDistancia
              ? [...OPCOES_ORDEM, { valor: "distancia:asc", texto: "Mais perto" }]
              : OPCOES_ORDEM
          }
          value={`${filtros.ordenarPor}:${filtros.ordem}`}
          onChange={(e) => {
            const [ordenarPor, ordem] = e.target.value.split(":");
            aoMudar({ ordenarPor, ordem } as Partial<FiltrosExcedentes>);
          }}
        />
      </div>
    </div>
  );
}
