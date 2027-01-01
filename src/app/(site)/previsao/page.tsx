"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { FormularioNovoExcedente } from "@/components/forms/FormularioNovoExcedente";
import { Aviso } from "@/components/ui/Aviso";
import { Botao } from "@/components/ui/Botao";
import { Entrada } from "@/components/ui/Campo";
import { Modal } from "@/components/ui/Modal";
import { Pagina } from "@/components/ui/Pagina";
import { PrecisaEntrar } from "@/components/ui/PrecisaEntrar";
import { useBuscarEstabelecimento } from "@/lib/hooks/useEstabelecimentos";
import { useMutation } from "@/lib/hooks/useMutation";
import type { PrevisaoBody, PrevisaoResponse } from "@/types/api";

const CONFIANCA = { baixa: "Confiança baixa", media: "Confiança média", alta: "Confiança alta" };

/** "12, 15,5 e 9" -> [12, 15.5, 9]. Devolve null se houver algo que não é número. */
function lerVendas(texto: string): number[] | null {
  const partes = texto
    .split(/[;\n]|,\s+|\s+/)
    .map((p) => p.trim())
    .filter(Boolean);
  const numeros = partes.map((p) => Number(p.replace(",", ".")));
  return numeros.length > 0 && numeros.every((n) => Number.isFinite(n) && n >= 0) ? numeros : null;
}

export default function PrevisaoPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const estabelecimentoId = session?.user?.estabelecimentoId ?? null;
  const estabelecimento = useBuscarEstabelecimento(estabelecimentoId).data?.estabelecimento;

  const { executar, carregando, erro, data } = useMutation<PrevisaoResponse, PrevisaoBody>();
  const [tipoAlimento, setTipoAlimento] = useState("");
  const [vendas, setVendas] = useState("");
  const [estoque, setEstoque] = useState("");
  const [erroVendas, setErroVendas] = useState<string>();
  const [publicando, setPublicando] = useState(false);

  if (status !== "loading" && !estabelecimentoId) {
    return <PrecisaEntrar titulo="Prever a sobra" texto="A previsão é para contas de estabelecimento." />;
  }

  async function aoEnviar(e: FormEvent) {
    e.preventDefault();
    const historico = lerVendas(vendas);
    if (!historico) {
      setErroVendas("Use só números separados por espaço, como 12 15 9.");
      return;
    }
    setErroVendas(undefined);
    if (!estabelecimento) return;
    await executar("/api/previsao", {
      nomeEstabelecimento: estabelecimento.nome,
      tipoEstabelecimento: estabelecimento.tipo,
      tipoAlimento,
      historicoVendasKg: historico,
      estoqueAtualKg: Number(estoque),
    });
  }

  const previsao = data?.previsao;

  return (
    <Pagina
      titulo="Quanto vai sobrar?"
      descricao="Informe as últimas vendas e o estoque de hoje. Dá para avisar quem busca antes de fechar a banca."
    >
      <div className="grid items-start gap-10 lg:grid-cols-2">
        <form onSubmit={aoEnviar} className="flex flex-col gap-5">
          <Entrada
            rotulo="Alimento"
            id="alimento"
            placeholder="tomate"
            required
            value={tipoAlimento}
            onChange={(e) => setTipoAlimento(e.target.value)}
          />
          <Entrada
            rotulo="Vendas dos últimos dias, em kg"
            id="vendas"
            placeholder="12 15 9 14"
            dica="Do dia mais antigo para o mais recente, separadas por espaço."
            erro={erroVendas}
            required
            value={vendas}
            onChange={(e) => setVendas(e.target.value)}
          />
          <Entrada
            rotulo="Estoque de hoje, em kg"
            id="estoque"
            type="number"
            inputMode="decimal"
            min={0}
            step="any"
            required
            value={estoque}
            onChange={(e) => setEstoque(e.target.value)}
          />
          {erro && <Aviso tom="erro">{erro}</Aviso>}
          <Botao type="submit" tamanho="lg" carregando={carregando} disabled={!estabelecimento}>
            Calcular
          </Botao>
        </form>

        <div aria-live="polite">
          {previsao && (
            <div className="etiqueta flex flex-col items-start gap-4 bg-manteiga px-6 pb-7 sm:px-8">
              <p className="font-semibold">Deve sobrar</p>
              <p className="cartaz tipo-num text-8xl">
                {previsao.excedentePrevistoKg.toLocaleString("pt-BR")}
                <span className="ml-2 text-4xl">kg</span>
              </p>
              <p>{previsao.explicacao}</p>
              <p className="text-sm font-semibold">{CONFIANCA[previsao.confianca]}</p>
              {previsao.excedentePrevistoKg > 0 && (
                <Botao onClick={() => setPublicando(true)}>Publicar este excedente</Botao>
              )}
            </div>
          )}
        </div>
      </div>

      {estabelecimentoId && previsao && (
        <Modal aberto={publicando} aoFechar={() => setPublicando(false)} titulo="Publicar excedente">
          <FormularioNovoExcedente
            estabelecimentoId={estabelecimentoId}
            inicial={{ tipoAlimento, quantidadeKg: previsao.excedentePrevistoKg }}
            aoCriar={() => router.push("/dashboard")}
          />
        </Modal>
      )}
    </Pagina>
  );
}
