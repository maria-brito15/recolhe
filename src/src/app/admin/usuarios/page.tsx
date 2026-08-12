"use client";

import { useState } from "react";
import { CabecalhoAdmin } from "@/components/admin/CabecalhoAdmin";
import { Tabela, TabelaCabecalho, TabelaLinha, TabelaCelula } from "@/components/admin/Tabela";
import { Paginacao } from "@/components/admin/Paginacao";
import { Botao } from "@/components/ui/Botao";
import { Entrada, Selecao } from "@/components/ui/Campo";
import { Selo } from "@/components/ui/Selo";
import { Modal } from "@/components/ui/Modal";
import { EstadoVazio } from "@/components/ui/EstadoVazio";
import { GradeEsqueletos } from "@/components/ui/Esqueleto";
import { useListarUsuariosAdmin, useDeletarUsuarioAdmin } from "@/lib/hooks/useAdmin";
import { FormularioCriarUsuarioAdmin } from "@/components/admin/FormularioCriarUsuarioAdmin";
import { FormularioEditarUsuarioAdmin } from "@/components/admin/FormularioEditarUsuarioAdmin";
import type { FiltrosUsuariosAdmin, UsuarioAdmin } from "@/types/admin";

const OPCOES_ROLE = [
  { valor: "", texto: "Todos os papéis" },
  { valor: "ESTABELECIMENTO", texto: "Estabelecimento" },
  { valor: "INSTITUICAO", texto: "Instituição" },
  { valor: "ADMIN", texto: "Administrador" },
];

const TOM_ROLE: Record<string, "lima" | "ambar" | "ardosia"> = {
  ESTABELECIMENTO: "lima",
  INSTITUICAO: "ambar",
  ADMIN: "ardosia",
};

function formatarData(data: string) {
  return new Date(data).toLocaleDateString("pt-BR");
}

export default function AdminUsuariosPage() {
  const [filtros, setFiltros] = useState<FiltrosUsuariosAdmin>({ page: 1, size: 20 });
  const { data, carregando, executar: recarregar } = useListarUsuariosAdmin(filtros);
  const { executar: deletar, carregando: deletando } = useDeletarUsuarioAdmin();

  const [modalCriar, setModalCriar] = useState(false);
  const [usuarioEditando, setUsuarioEditando] = useState<UsuarioAdmin | null>(null);
  const [usuarioExcluindo, setUsuarioExcluindo] = useState<UsuarioAdmin | null>(null);

  const total = data?.total ?? 0;
  const size = filtros.size ?? 20;
  const totalPaginas = Math.max(1, Math.ceil(total / size));

  async function confirmarExclusao() {
    if (!usuarioExcluindo) return;
    await deletar(`/api/admin/usuarios/${usuarioExcluindo.id}`);
    setUsuarioExcluindo(null);
    recarregar();
  }

  return (
    <>
      <CabecalhoAdmin
        eyebrow="Administração"
        titulo="Usuários"
        descricao="Contas de estabelecimentos, instituições e administradores da rede."
        acao={<Botao onClick={() => setModalCriar(true)}>+ Novo usuário</Botao>}
      />

      <div className="px-8 py-8 flex flex-col gap-6">
        <div className="grid sm:grid-cols-2 gap-3 max-w-2xl">
          <Entrada
            rotulo="Buscar"
            id="busca-usuarios"
            placeholder="Nome ou email"
            value={filtros.busca ?? ""}
            onChange={(e) => setFiltros({ ...filtros, busca: e.target.value || undefined, page: 1 })}
          />
          <Selecao
            rotulo="Papel"
            id="filtro-role"
            opcoes={OPCOES_ROLE}
            value={filtros.role ?? ""}
            onChange={(e) =>
              setFiltros({
                ...filtros,
                role: (e.target.value || undefined) as FiltrosUsuariosAdmin["role"],
                page: 1,
              })
            }
          />
        </div>

        {carregando && <GradeEsqueletos quantidade={3} />}

        {!carregando && data && data.usuarios.length === 0 && (
          <EstadoVazio titulo="Nenhum usuário encontrado" texto="Ajuste os filtros ou cadastre um novo usuário." />
        )}

        {!carregando && data && data.usuarios.length > 0 && (
          <>
            <Tabela>
              <TabelaCabecalho colunas={["Nome", "Email", "Papel", "Vínculo", "Criado em", ""]} />
              <tbody>
                {data.usuarios.map((usuario) => (
                  <TabelaLinha key={usuario.id}>
                    <TabelaCelula className="font-medium text-grafite">{usuario.nome}</TabelaCelula>
                    <TabelaCelula className="text-grafite-suave">{usuario.email}</TabelaCelula>
                    <TabelaCelula>
                      <Selo tom={TOM_ROLE[usuario.role] ?? "neutro"}>{usuario.role}</Selo>
                    </TabelaCelula>
                    <TabelaCelula className="text-grafite-suave">
                      {usuario.estabelecimento?.nome ?? usuario.instituicao?.nome ?? "—"}
                    </TabelaCelula>
                    <TabelaCelula className="tipo-num text-xs text-grafite-suave/80">
                      {formatarData(usuario.criadoEm)}
                    </TabelaCelula>
                    <TabelaCelula>
                      <div className="flex items-center gap-2 justify-end">
                        <button
                          onClick={() => setUsuarioEditando(usuario)}
                          className="text-xs text-lima-alta hover:underline"
                        >
                          Editar
                        </button>
                        <button
                          onClick={() => setUsuarioExcluindo(usuario)}
                          className="text-xs text-vermelho hover:underline"
                        >
                          Excluir
                        </button>
                      </div>
                    </TabelaCelula>
                  </TabelaLinha>
                ))}
              </tbody>
            </Tabela>

            <Paginacao
              pagina={filtros.page ?? 1}
              totalPaginas={totalPaginas}
              aoMudar={(p) => setFiltros({ ...filtros, page: p })}
            />
          </>
        )}
      </div>

      <Modal aberto={modalCriar} aoFechar={() => setModalCriar(false)} titulo="Novo usuário">
        <FormularioCriarUsuarioAdmin
          aoCriar={() => {
            setModalCriar(false);
            recarregar();
          }}
        />
      </Modal>

      <Modal
        aberto={!!usuarioEditando}
        aoFechar={() => setUsuarioEditando(null)}
        titulo={`Editar ${usuarioEditando?.nome ?? ""}`}
      >
        {usuarioEditando && (
          <FormularioEditarUsuarioAdmin
            usuario={usuarioEditando}
            aoSalvar={() => {
              setUsuarioEditando(null);
              recarregar();
            }}
          />
        )}
      </Modal>

      <Modal
        aberto={!!usuarioExcluindo}
        aoFechar={() => setUsuarioExcluindo(null)}
        titulo="Excluir usuário"
      >
        <p className="text-sm text-grafite-suave">
          Tem certeza que deseja excluir <strong className="text-grafite">{usuarioExcluindo?.nome}</strong>?
          Esta ação não pode ser desfeita.
        </p>
        <div className="flex gap-3 mt-5">
          <Botao variante="perigo" carregando={deletando} onClick={confirmarExclusao}>
            Excluir
          </Botao>
          <Botao variante="fantasma" onClick={() => setUsuarioExcluindo(null)}>
            Cancelar
          </Botao>
        </div>
      </Modal>
    </>
  );
}
