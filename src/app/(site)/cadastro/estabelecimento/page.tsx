"use client";

import { useSession } from "next-auth/react";
import { FormularioOrganizacao } from "@/components/forms/FormularioOrganizacao";
import { Aviso } from "@/components/ui/Aviso";
import { Linhas } from "@/components/ui/Esqueleto";
import { Pagina } from "@/components/ui/Pagina";
import { PrecisaEntrar } from "@/components/ui/PrecisaEntrar";
import { useBuscarEstabelecimento } from "@/lib/hooks/useEstabelecimentos";
import { ROTULO_TIPO_ESTABELECIMENTO } from "@/lib/rotulos";

export default function CadastroEstabelecimentoPage() {
  const { data: session, status } = useSession();
  const id = session?.user?.estabelecimentoId ?? null;
  const { data, erro } = useBuscarEstabelecimento(id);

  if (status !== "loading" && !id) {
    return <PrecisaEntrar titulo="Seu estabelecimento" texto="Esta página é para contas de estabelecimento." />;
  }

  return (
    <Pagina titulo="Seu estabelecimento" descricao="O endereço define quais instituições recebem os seus convites." estreita>
      {erro && <Aviso tom="erro">{erro}</Aviso>}
      {!data && !erro && <Linhas quantidade={4} />}
      {data && (
        <FormularioOrganizacao
          key={data.estabelecimento.id}
          url={`/api/estabelecimentos/${id}`}
          inicial={data.estabelecimento}
          tipos={ROTULO_TIPO_ESTABELECIMENTO}
        />
      )}
    </Pagina>
  );
}
