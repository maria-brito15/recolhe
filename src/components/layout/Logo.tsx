export function Logo({ className = "", claro = false }: { className?: string; claro?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-2 font-display font-extrabold tracking-tight ${claro ? "text-papel" : "text-tinta"} ${className}`}
    >
      <svg width="1.15em" height="1.3em" viewBox="0 0 40 46" fill="none" aria-hidden="true">
        <path d="M10 0h20l10 10v36H0V10z" fill={claro ? "var(--color-manteiga)" : "var(--color-tomate)"} />
        <circle cx="20" cy="9" r="4" fill={claro ? "var(--color-tomate)" : "var(--color-papel)"} />
        <path
          d="M12 39V20h9.5a6.2 6.2 0 0 1 1.6 12.2L29 39M12 32h10"
          stroke={claro ? "var(--color-tinta)" : "var(--color-papel)"}
          strokeWidth="5"
        />
      </svg>
      ReColhe
    </span>
  );
}
