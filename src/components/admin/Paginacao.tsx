import { Botao } from "@/components/ui/Botao";

export function Paginacao({
  pagina,
  totalPaginas,
  aoMudar,
}: {
  pagina: number;
  totalPaginas: number;
  aoMudar: (pagina: number) => void;
}) {
  if (totalPaginas <= 1) return null;
  return (
    <nav aria-label="Páginas" className="flex items-center justify-center gap-3 py-6">
      <Botao variante="secundario" tamanho="sm" disabled={pagina <= 1} onClick={() => aoMudar(pagina - 1)}>
        Anterior
      </Botao>
      <span className="tipo-num text-sm text-tinta-suave">
        {pagina} de {totalPaginas}
      </span>
      <Botao
        variante="secundario"
        tamanho="sm"
        disabled={pagina >= totalPaginas}
        onClick={() => aoMudar(pagina + 1)}
      >
        Próxima
      </Botao>
    </nav>
  );
}
