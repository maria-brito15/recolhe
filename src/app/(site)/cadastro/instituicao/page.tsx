"use client";

import { useSession } from "next-auth/react";
import { FormularioOrganizacao } from "@/components/forms/FormularioOrganizacao";
import { Aviso } from "@/components/ui/Aviso";
import { Linhas } from "@/components/ui/Esqueleto";
import { Pagina } from "@/components/ui/Pagina";
import { PrecisaEntrar } from "@/components/ui/PrecisaEntrar";
import { useBuscarInstituicao } from "@/lib/hooks/useInstituicoes";
import { ROTULO_TIPO_INSTITUICAO } from "@/lib/rotulos";

export default function CadastroInstituicaoPage() {
  const { data: session, status } = useSession();
  const id = session?.user?.instituicaoId ?? null;
  const { data, erro } = useBuscarInstituicao(id);

  if (status !== "loading" && !id) {
    return <PrecisaEntrar titulo="Sua instituição" texto="Esta página é para contas de instituição." />;
  }

  return (
    <Pagina titulo="Sua instituição" descricao="O endereço e a capacidade definem quais convites chegam para vocês." estreita>
      {erro && <Aviso tom="erro">{erro}</Aviso>}
      {!data && !erro && <Linhas quantidade={4} />}
      {data && (
        <FormularioOrganizacao
          key={data.instituicao.id}
          url={`/api/instituicoes/${id}`}
          inicial={data.instituicao}
          tipos={ROTULO_TIPO_INSTITUICAO}
          comCapacidade
        />
      )}
    </Pagina>
  );
}
