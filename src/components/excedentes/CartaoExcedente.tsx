import Link from "next/link";
import { Alimento, desenhoDe } from "@/components/ui/Alimento";
import { SeloStatus } from "@/components/ui/Selo";
import { formatarPrazo, ROTULO_TIPO_ESTABELECIMENTO } from "@/lib/rotulos";
import type { Excedente } from "@/types/api";

/** A etiqueta amarela é o sinal de "ainda dá para pegar"; as demais ficam apagadas. */
export function CartaoExcedente({
  excedente,
}: {
  excedente: Excedente & { distanciaKm?: number | null };
}) {
  const { estabelecimento } = excedente;
  const disponivel = excedente.status === "DISPONIVEL";

  return (
    <Link href={`/excedentes/${excedente.id}`} className="group block h-full">
      <article
        className={`etiqueta flex h-full flex-col gap-4 px-5 pb-5 ${disponivel ? "bg-manteiga" : "bg-papel-3"}`}
      >
        <div className="flex items-center justify-between gap-3">
          <p className="cartaz tipo-num text-6xl">
            {excedente.quantidadeKg.toLocaleString("pt-BR")}
            <span className="ml-1 text-3xl">kg</span>
          </p>
          <Alimento
            nome={desenhoDe(excedente.tipoAlimento)}
            className={`size-16 ${disponivel ? "" : "opacity-50 grayscale"}`}
          />
        </div>
        <h3 className="font-display text-xl leading-tight font-bold underline-offset-4 group-hover:underline">
          {excedente.tipoAlimento}
        </h3>
        <div className="mt-auto border-t-2 border-tinta pt-3 text-sm">
          {estabelecimento && (
            <p>
              {estabelecimento.nome}
              <span className="block">
                {ROTULO_TIPO_ESTABELECIMENTO[estabelecimento.tipo]}
                {excedente.distanciaKm != null &&
                  `, a ${excedente.distanciaKm.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} km`}
              </span>
            </p>
          )}
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <p className="font-semibold">Até {formatarPrazo(excedente.previstoPara)}</p>
            {!disponivel && <SeloStatus status={excedente.status} />}
          </div>
        </div>
      </article>
    </Link>
  );
}
