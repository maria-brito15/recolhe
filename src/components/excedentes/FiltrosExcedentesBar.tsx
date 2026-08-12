"use client";

import { Selecao, Entrada } from "@/components/ui/Campo";
import type { FiltrosExcedentes } from "@/types/api";

const OPCOES_STATUS = [
  { valor: "", texto: "Todos os status" },
  { valor: "DISPONIVEL", texto: "Disponível" },
  { valor: "RESERVADO", texto: "Reservado" },
  { valor: "COLETADO", texto: "Coletado" },
  { valor: "EXPIRADO", texto: "Expirado" },
];

const OPCOES_TIPO_ESTAB = [
  { valor: "", texto: "Todos os tipos" },
  { valor: "FEIRA", texto: "Feira" },
  { valor: "MERCADO", texto: "Mercado" },
  { valor: "PRODUTOR", texto: "Produtor" },
];

const OPCOES_ORDEM = [
  { valor: "previstoPara:asc", texto: "Prazo mais próximo" },
  { valor: "criadoEm:desc", texto: "Mais recentes" },
  { valor: "quantidadeKg:desc", texto: "Maior quantidade" },
];

export function FiltrosExcedentesBar({
  filtros,
  aoMudar,
}: {
  filtros: FiltrosExcedentes;
  aoMudar: (filtros: FiltrosExcedentes) => void;
}) {
  const ordemAtual = `${filtros.ordenarPor ?? "previstoPara"}:${filtros.ordem ?? "asc"}`;

  return (
    <div className="grid sm:grid-cols-4 gap-3">
      <Entrada
        rotulo="Buscar alimento"
        id="busca"
        placeholder="ex.: banana, pão, verduras"
        value={filtros.busca ?? ""}
        onChange={(e) => aoMudar({ ...filtros, busca: e.target.value || undefined, page: 1 })}
      />
      <Selecao
        rotulo="Status"
        id="status"
        opcoes={OPCOES_STATUS}
        value={filtros.status ?? ""}
        onChange={(e) =>
          aoMudar({
            ...filtros,
            status: (e.target.value || undefined) as FiltrosExcedentes["status"],
            page: 1,
          })
        }
      />
      <Selecao
        rotulo="Tipo de estabelecimento"
        id="tipoEstabelecimento"
        opcoes={OPCOES_TIPO_ESTAB}
        value={filtros.tipoEstabelecimento ?? ""}
        onChange={(e) =>
          aoMudar({
            ...filtros,
            tipoEstabelecimento: (e.target.value || undefined) as FiltrosExcedentes["tipoEstabelecimento"],
            page: 1,
          })
        }
      />
      <Selecao
        rotulo="Ordenar por"
        id="ordenarPor"
        opcoes={OPCOES_ORDEM}
        value={ordemAtual}
        onChange={(e) => {
          const [ordenarPor, ordem] = e.target.value.split(":") as [
            FiltrosExcedentes["ordenarPor"],
            "asc" | "desc",
          ];
          aoMudar({ ...filtros, ordenarPor, ordem, page: 1 });
        }}
      />
    </div>
  );
}
