"use client";

import { useState } from "react";
import { useListarExcedentes } from "@/lib/hooks/useExcedentes";
import { CartaoExcedente } from "@/components/excedentes/CartaoExcedente";
import { FiltrosExcedentesBar } from "@/components/excedentes/FiltrosExcedentesBar";
import { GradeEsqueletos } from "@/components/ui/Esqueleto";
import { EstadoVazio } from "@/components/ui/EstadoVazio";
import { Botao } from "@/components/ui/Botao";
import type { FiltrosExcedentes } from "@/types/api";

export default function ExcedentesPage() {
  const [filtros, setFiltros] = useState<FiltrosExcedentes>({
    status: "DISPONIVEL",
    ordenarPor: "previstoPara",
    ordem: "asc",
    page: 1,
  });

  const { data, carregando, erro } = useListarExcedentes(filtros);

  const total = data?.total ?? 0;
  const size = filtros.size ?? 12;
  const totalPaginas = Math.max(1, Math.ceil(total / size));
  const paginaAtual = filtros.page ?? 1;

  return (
    <div className="mx-auto max-w-6xl px-6 py-12 w-full flex-1">
      <div className="mb-8">
        <span className="text-xs uppercase tracking-widest text-lima-alta">
          Excedentes na rede
        </span>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl tracking-tight">
          O que está disponível agora
        </h1>
        <p className="mt-2 text-grafite-suave max-w-xl">
          Filtre por tipo, status e o que você está procurando. Cada card leva
          ao detalhe do excedente e às instituições compatíveis.
        </p>
      </div>

      <div className="mb-8">
        <FiltrosExcedentesBar filtros={filtros} aoMudar={setFiltros} />
      </div>

      {carregando && <GradeEsqueletos />}

      {!carregando && erro && (
        <EstadoVazio
          titulo="Não foi possível carregar os excedentes"
          texto="Verifique sua conexão e tente novamente em instantes."
        />
      )}

      {!carregando && !erro && data && data.excedentes.length === 0 && (
        <EstadoVazio
          titulo="Nada por aqui ainda"
          texto="Nenhum excedente encontrado com esses filtros. Tente ampliar a busca ou volte mais tarde."
        />
      )}

      {!carregando && !erro && data && data.excedentes.length > 0 && (
        <>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {data.excedentes.map((excedente) => (
              <CartaoExcedente key={excedente.id} excedente={excedente} />
            ))}
          </div>

          {totalPaginas > 1 && (
            <div className="mt-10 flex items-center justify-center gap-3">
              <Botao
                variante="secundario"
                tamanho="sm"
                disabled={paginaAtual <= 1}
                onClick={() => setFiltros({ ...filtros, page: paginaAtual - 1 })}
              >
                Anterior
              </Botao>
              <span className="tipo-num text-sm text-grafite-suave">
                {paginaAtual} de {totalPaginas}
              </span>
              <Botao
                variante="secundario"
                tamanho="sm"
                disabled={paginaAtual >= totalPaginas}
                onClick={() => setFiltros({ ...filtros, page: paginaAtual + 1 })}
              >
                Próxima
              </Botao>
            </div>
          )}
        </>
      )}
    </div>
  );
}
