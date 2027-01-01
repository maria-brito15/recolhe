"use client";

import { useCallback, useState } from "react";
import { useSession } from "next-auth/react";
import { Paginacao } from "@/components/admin/Paginacao";
import { CartaoExcedente } from "@/components/excedentes/CartaoExcedente";
import { FiltrosExcedentesBar } from "@/components/excedentes/FiltrosExcedentesBar";
import { Aviso } from "@/components/ui/Aviso";
import { GradeEsqueletos } from "@/components/ui/Esqueleto";
import { EstadoVazio } from "@/components/ui/EstadoVazio";
import { Pagina } from "@/components/ui/Pagina";
import { PrecisaEntrar } from "@/components/ui/PrecisaEntrar";
import { useListarExcedentes } from "@/lib/hooks/useExcedentes";
import { useBuscarInstituicao } from "@/lib/hooks/useInstituicoes";
import type { FiltrosExcedentes } from "@/types/api";

const TAMANHO = 12;

export default function ExcedentesPage() {
  const { data: session, status } = useSession();
  const [filtros, setFiltros] = useState<FiltrosExcedentes>({
    status: "DISPONIVEL",
    ordenarPor: "previstoPara",
    ordem: "asc",
    page: 1,
  });
  const mudar = useCallback(
    (mudanca: Partial<FiltrosExcedentes>) => setFiltros((atual) => ({ ...atual, page: 1, ...mudanca })),
    [],
  );

  const instituicao = useBuscarInstituicao(session?.user?.instituicaoId ?? null).data?.instituicao;
  const { data, carregando, erro } = useListarExcedentes(
    session?.user
      ? {
          ...filtros,
          size: TAMANHO,
          // Com a posição da instituição, cada etiqueta mostra a distância.
          latitude: instituicao?.latitude,
          longitude: instituicao?.longitude,
        }
      : null,
  );

  if (status === "unauthenticated") {
    return (
      <PrecisaEntrar titulo="Excedentes" texto="Os alimentos disponíveis aparecem para quem tem conta." />
    );
  }

  return (
    <Pagina titulo="O que tem hoje">
      <div className="mb-8">
        <FiltrosExcedentesBar
          filtros={filtros}
          podeOrdenarPorDistancia={!!instituicao}
          aoMudar={mudar}
        />
      </div>

      {erro && <Aviso tom="erro">{erro}</Aviso>}
      {(carregando || status === "loading") && <GradeEsqueletos />}
      {data && data.excedentes.length === 0 && (
        <EstadoVazio
          titulo="Nada com esses filtros"
          texto="Troque a situação ou apague a busca para ver mais."
        />
      )}
      {data && data.excedentes.length > 0 && (
        <>
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {data.excedentes.map((excedente) => (
              <li key={excedente.id}>
                <CartaoExcedente excedente={excedente} />
              </li>
            ))}
          </ul>
          <Paginacao
            pagina={filtros.page ?? 1}
            totalPaginas={Math.ceil(data.total / TAMANHO)}
            aoMudar={(page) => {
              mudar({ page });
              window.scrollTo({ top: 0 });
            }}
          />
        </>
      )}
    </Pagina>
  );
}
