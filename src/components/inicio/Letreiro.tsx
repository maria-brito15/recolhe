import { Alimento, type NomeAlimento } from "@/components/ui/Alimento";

const PREGOES: [string, NomeAlimento][] = [
  ["Olha a xepa boa!", "tomate"],
  ["Tá no ponto pra panela", "cenoura"],
  ["Pode levar, freguesia", "banana"],
  ["Aqui nada vai pro lixo", "folhas"],
  ["Hoje tem sopa", "pao"],
];

/** Faixa de pregões. Anda só quando a página rola, então não há movimento para pausar. */
export function Letreiro() {
  return (
    <div aria-hidden="true" className="overflow-hidden border-y-[3px] border-tinta bg-manteiga py-3">
      <div className="letreiro flex w-max items-center gap-6">
        {[...PREGOES, ...PREGOES].map(([texto, desenho], i) => (
          <span key={i} className="flex items-center gap-6">
            <span className="cartaz text-3xl whitespace-nowrap sm:text-5xl">{texto}</span>
            <Alimento nome={desenho} className="size-9 sm:size-12" />
          </span>
        ))}
      </div>
    </div>
  );
}
