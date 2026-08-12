import { Cartao } from "@/components/ui/Cartao";

export interface MembroEquipe {
  nome: string;
  papel: string;
  bio?: string;
  iniciais: string;
}

const CORES_AVATAR = [
  "bg-lima-clara text-lima-escura",
  "bg-ambar-clara text-ambar-alta",
  "bg-creme-alto-2 text-ardosia-alta",
];

export function CartaoMembro({ membro, indice }: { membro: MembroEquipe; indice: number }) {
  const cor = CORES_AVATAR[indice % CORES_AVATAR.length];

  return (
    <Cartao className="p-6 flex flex-col items-center text-center gap-3">
      <div
        className={`h-16 w-16 rounded-full flex items-center justify-center font-display text-xl font-semibold ${cor}`}
        aria-hidden="true"
      >
        {membro.iniciais}
      </div>
      <div>
        <h3 className="font-display text-lg leading-snug">{membro.nome}</h3>
        <p className="text-sm text-lima-alta font-medium">{membro.papel}</p>
      </div>
      {membro.bio && (
        <p className="text-sm text-grafite-suave leading-relaxed">{membro.bio}</p>
      )}
    </Cartao>
  );
}
