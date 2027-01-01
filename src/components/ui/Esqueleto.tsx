export function Linhas({ quantidade = 3 }: { quantidade?: number }) {
  return (
    <div role="status" className="space-y-2">
      <span className="sr-only">Carregando</span>
      {Array.from({ length: quantidade }, (_, i) => (
        <div key={i} className="h-16 animate-pulse rounded-2xl bg-papel-3" />
      ))}
    </div>
  );
}

export function GradeEsqueletos({ quantidade = 6 }: { quantidade?: number }) {
  return (
    <div role="status" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      <span className="sr-only">Carregando</span>
      {Array.from({ length: quantidade }, (_, i) => (
        <div key={i} className="h-56 animate-pulse rounded-2xl bg-papel-3" />
      ))}
    </div>
  );
}
