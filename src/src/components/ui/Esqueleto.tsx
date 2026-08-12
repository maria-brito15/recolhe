export function EsqueletoCartao() {
  return (
    <div className="rounded-2xl border border-linha bg-creme-alto p-5 h-[172px] flex flex-col gap-3 animate-pulse">
      <div className="h-5 w-2/3 bg-creme-alto-2 rounded" />
      <div className="h-8 w-1/3 bg-creme-alto-2 rounded" />
      <div className="mt-auto h-3 w-full bg-creme-alto-2 rounded" />
      <div className="h-3 w-2/3 bg-creme-alto-2 rounded" />
    </div>
  );
}

export function GradeEsqueletos({ quantidade = 6 }: { quantidade?: number }) {
  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
      {Array.from({ length: quantidade }).map((_, i) => (
        <EsqueletoCartao key={i} />
      ))}
    </div>
  );
}
